'use strict';

module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('monitored_sites', 'last_status', {
      type: Sequelize.ENUM('up', 'down'),
      allowNull: true,
      comment: 'Last check status'
    });

    await queryInterface.addColumn('monitored_sites', 'last_checked_at', {
      type: Sequelize.DATE,
      allowNull: true
    });

    await queryInterface.addColumn('monitored_sites', 'last_response_time', {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment: 'Last response time ms'
    });

    await queryInterface.addColumn('monitored_sites', 'failure_count', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
      comment: 'Consecutive failure count for retry logic'
    });

    // Update indexes
    await queryInterface.addIndex('monitored_sites', ['last_checked_at']);
    await queryInterface.addIndex('monitored_sites', ['failure_count']);
    await queryInterface.addIndex('monitored_sites', ['is_paused']);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('monitored_sites', 'last_status');
    await queryInterface.removeColumn('monitored_sites', 'last_checked_at');
    await queryInterface.removeColumn('monitored_sites', 'last_response_time');
    await queryInterface.removeColumn('monitored_sites', 'failure_count');

    await queryInterface.removeIndex('monitored_sites', ['last_checked_at']);
    await queryInterface.removeIndex('monitored_sites', ['failure_count']);
    await queryInterface.removeIndex('monitored_sites', ['is_paused']);
  }
};

