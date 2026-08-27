const { DataTypes } = require('sequelize');
const sequelize = require('../config/bd');

const ArtistaFilme = sequelize.define(
  'ArtistaFilme',
  {
    artistaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Artistas',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    filmeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Filmes',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    }
  },
  {
    tableName: 'ArtistaFilmes',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['artistaId', 'filmeId']
      }
    ]
  }
);

module.exports = ArtistaFilme;
