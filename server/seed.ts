import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { users } from '@shared/schema';

async function seed() {
  console.log('Seeding database...');

  // Create default admin user
  const hashedPassword = await bcrypt.hash('dashboard', 10);
  
  try {
    // Check if admin user already exists
    const existingAdmin = await db.select().from(users).where(eq(users.username, 'admin'));
    
    if (existingAdmin.length === 0) {
      await db.insert(users).values({
        username: 'admin',
        password: hashedPassword,
        email: 'admin@dashboard.local',
        firstName: 'Admin',
        lastName: 'User',
        isAdmin: true,
      });
      console.log('✅ Default admin user created (username: admin, password: dashboard)');
    } else {
      console.log('ℹ️  Admin user already exists');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
  
  console.log('Seeding complete!');
}

seed();
