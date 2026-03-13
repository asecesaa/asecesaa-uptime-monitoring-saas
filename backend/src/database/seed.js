require('dotenv').config();
const { sequelize } = require('../config/database');
const { Plan, User } = require('../models');

const plans = [
  {
    name: 'Free',
    slug: 'free',
    description: 'Perfect for individuals and small projects',
    price: 0,
    billingPeriod: 'monthly',
    maxWebsites: 3,
    checkInterval: 60,
    features: {
      monitors: 3,
      checkInterval: '60s',
      notifications: ['email'],
      statusPage: false,
      whiteLabel: false,
      apiAccess: false,
      teamMembers: 1
    },
    emailNotifications: true,
    telegramNotifications: false,
    slackNotifications: false,
    smsNotifications: false,
    publicStatusPage: false,
    whiteLabel: false,
    customDomain: false,
    apiAccess: false,
    teamMembers: 1,
    isPopular: false,
    sortOrder: 1
  },
  {
    name: 'Pro',
    slug: 'pro',
    description: 'Best for growing businesses',
    price: 19.99,
    billingPeriod: 'monthly',
    maxWebsites: 50,
    checkInterval: 30,
    features: {
      monitors: 50,
      checkInterval: '30s',
      notifications: ['email', 'telegram', 'slack'],
      statusPage: true,
      whiteLabel: false,
      apiAccess: false,
      teamMembers: 5
    },
    emailNotifications: true,
    telegramNotifications: true,
    slackNotifications: true,
    smsNotifications: false,
    publicStatusPage: true,
    whiteLabel: false,
    customDomain: false,
    apiAccess: false,
    teamMembers: 5,
    isPopular: true,
    sortOrder: 2
  },
  {
    name: 'Business',
    slug: 'business',
    description: 'For enterprise teams with advanced needs',
    price: 49.99,
    billingPeriod: 'monthly',
    maxWebsites: -1,
    checkInterval: 15,
    features: {
      monitors: 'unlimited',
      checkInterval: '15s',
      notifications: ['email', 'telegram', 'slack', 'sms'],
      statusPage: true,
      whiteLabel: true,
      apiAccess: true,
      teamMembers: -1
    },
    emailNotifications: true,
    telegramNotifications: true,
    slackNotifications: true,
    smsNotifications: true,
    publicStatusPage: true,
    whiteLabel: true,
    customDomain: true,
    apiAccess: true,
    teamMembers: -1,
    isPopular: false,
    sortOrder: 3
  }
];

async function seed() {
  try {
    console.log('\U0001F331 Starting database seed...');

    // Connect to database
    await sequelize.authenticate();
    console.log('✓ Database connected');

    // Sync models
    await sequelize.sync({ force: true });
    console.log('✓ Database synced');

    // Create plans
    for (const planData of plans) {
      const [plan, created] = await Plan.findOrCreate({
        where: { slug: planData.slug },
        defaults: planData
      });

      if (created) {
        console.log(`✓ Created plan: ${plan.name}`);

      } else {
        console.log(`✓ Plan already exists: ${plan.name}`);
      }
    }

    // Create default users if not exist
    const freePlan = await Plan.findOne({ where: { slug: 'free' } });

    const adminUserData = {
      username: 'admin',
      email: 'admin@uptimeguard.com',
      password: 'Admin123!',
      name: 'System Admin',
      company: 'UptimeGuard',
      role: 'admin',
      planId: freePlan?.id
    };
    let admin = await User.findOne({ where: { username: 'admin' } });
    if (!admin) {
      admin = await User.create(adminUserData);
      console.log(`✓ Created admin user: ${admin.username} (pw: Admin123!)`);
    } else {
      // Update if needed
      await admin.update({
        email: adminUserData.email,
        name: adminUserData.name,
        company: adminUserData.company,
        role: adminUserData.role,
        planId: adminUserData.planId,
        password: adminUserData.password // Triggers bcrypt hook
      });
      console.log(`✓ Updated admin user: ${admin.username} (pw: Admin123!)`);
    }

    const testUserData = {
      username: 'test',
      email: 'test@uptimeguard.com',
      password: 'test123',
      name: 'Test User',
      role: 'user',
      planId: freePlan?.id
    };
    const [test, testCreated] = await User.findOrCreate({
      where: { username: 'test' },
      defaults: testUserData
    });
    if (testCreated) {
      console.log(`✓ Created test user: ${test.username} (pw: test123)`);
    } else {
      console.log(`✓ Test user exists: ${test.username}`);
    }

    console.log('✅ Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();
