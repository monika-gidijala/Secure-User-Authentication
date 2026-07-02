const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'users.json');

// Initialize the database file if it doesn't exist
async function initDb() {
  try {
    await fs.access(DB_PATH);
  } catch (error) {
    // If file doesn't exist, create it with a seed admin user
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const seedData = [
      {
        id: 'admin-uuid-0000',
        name: 'System Admin',
        email: 'admin@example.com',
        password: adminPasswordHash,
        role: 'admin',
        createdAt: new Date().toISOString()
      }
    ];
    await writeDb(seedData);
    console.log('Database initialized with default admin (admin@example.com / admin123)');
  }
}

// Read database
async function readDb() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

// Write database atomically using a temporary file
async function writeDb(data) {
  const tempPath = `${DB_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, DB_PATH);
}

// Public DB operations
const db = {
  async getUsers() {
    await initDb();
    return await readDb();
  },

  async getUserById(id) {
    const users = await this.getUsers();
    return users.find(u => u.id === id);
  },

  async getUserByEmail(email) {
    const users = await this.getUsers();
    const normalizedEmail = email.toLowerCase().trim();
    return users.find(u => u.email.toLowerCase().trim() === normalizedEmail);
  },

  async createUser(user) {
    const users = await this.getUsers();
    
    // Hash password
    const hashedPassword = await bcrypt.hash(user.password, 10);
    
    const newUser = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: user.name,
      email: user.email.toLowerCase().trim(),
      password: hashedPassword,
      role: user.role || 'user',
      createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    await writeDb(users);
    
    // Return user without password
    const { password, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  },

  async updateUser(id, updates) {
    const users = await this.getUsers();
    const userIndex = users.findIndex(u => u.id === id);
    if (userIndex === -1) return null;

    // Hash password if it is being updated
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    // Prevent changing role if it's the last admin
    if (updates.role && updates.role !== 'admin' && users[userIndex].role === 'admin') {
      const adminCount = users.filter(u => u.role === 'admin').length;
      if (adminCount <= 1) {
        throw new Error('Cannot downgrade the only administrator.');
      }
    }

    const updatedUser = {
      ...users[userIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    users[userIndex] = updatedUser;
    await writeDb(users);

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  },

  async deleteUser(id) {
    const users = await this.getUsers();
    const user = users.find(u => u.id === id);
    if (!user) return false;

    // Prevent deleting the last admin
    if (user.role === 'admin') {
      const adminCount = users.filter(u => u.role === 'admin').length;
      if (adminCount <= 1) {
        throw new Error('Cannot delete the only administrator.');
      }
    }

    const filteredUsers = users.filter(u => u.id !== id);
    await writeDb(filteredUsers);
    return true;
  }
};

module.exports = db;
