const config = require('../../config');
const providers = config.providers;
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const moment = require('moment');

module.exports = function(sequelize, DataTypes) {
  const houses = sequelize.define(
    'houses',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },

house_number: {
        type: DataTypes.TEXT,

      },

owner_name: {
        type: DataTypes.TEXT,

      },

address: {
        type: DataTypes.TEXT,

      },

price: {
        type: DataTypes.DECIMAL,

      },

approved: {
        type: DataTypes.BOOLEAN,

        allowNull: false,
        defaultValue: false,

      },

      importHash: {
        type: DataTypes.STRING(255),
        allowNull: true,
        unique: true,
      },
    },
    {
      timestamps: true,
      paranoid: true,
      freezeTableName: true,
    },
  );

  houses.associate = (db) => {

    db.houses.belongsTo(db.users, {
      as: 'createdBy',
    });

    db.houses.belongsTo(db.users, {
      as: 'updatedBy',
    });
  };

  return houses;
};

