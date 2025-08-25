
const db = require('../models');
const crypto = require('crypto');
const Utils = require('../utils');

const Sequelize = db.Sequelize;
const Op = Sequelize.Op;

module.exports = class HousesDBApi {

    static async create(data, options) {
        const currentUser = (options && options.currentUser) || { id: null };
        const transaction = (options && options.transaction) || undefined;

        const houses = await db.houses.create(
            {
                id: data.id || undefined,

        house_number: data.house_number
        ||
        null
            ,

        owner_name: data.owner_name
        ||
        null
            ,

        address: data.address
        ||
        null
            ,

        price: data.price
        ||
        null
            ,

        approved: data.approved
        ||
        false

            ,

            importHash: data.importHash || null,
            createdById: currentUser.id,
            updatedById: currentUser.id,
    },
        { transaction },
    );

        return houses;
    }

    static async bulkImport(data, options) {
        const currentUser = (options && options.currentUser) || { id: null };
        const transaction = (options && options.transaction) || undefined;

        // Prepare data - wrapping individual data transformations in a map() method
        const housesData = data.map((item, index) => ({
                id: item.id || undefined,

                house_number: item.house_number
            ||
            null
            ,

                owner_name: item.owner_name
            ||
            null
            ,

                address: item.address
            ||
            null
            ,

                price: item.price
            ||
            null
            ,

                approved: item.approved
            ||
            false

            ,

            importHash: item.importHash || null,
            createdById: currentUser.id,
            updatedById: currentUser.id,
            createdAt: new Date(Date.now() + index * 1000),
    }));

        // Bulk create items
        const houses = await db.houses.bulkCreate(housesData, { transaction });

        return houses;
    }

    static async update(id, data, options) {
        const currentUser = (options && options.currentUser) || {id: null};
        const transaction = (options && options.transaction) || undefined;

        const houses = await db.houses.findByPk(id, {}, {transaction});

        const updatePayload = {};

        if (data.house_number !== undefined) updatePayload.house_number = data.house_number;

        if (data.owner_name !== undefined) updatePayload.owner_name = data.owner_name;

        if (data.address !== undefined) updatePayload.address = data.address;

        if (data.price !== undefined) updatePayload.price = data.price;

        if (data.approved !== undefined) updatePayload.approved = data.approved;

        updatePayload.updatedById = currentUser.id;

        await houses.update(updatePayload, {transaction});

        return houses;
    }

    static async deleteByIds(ids, options) {
        const currentUser = (options && options.currentUser) || { id: null };
        const transaction = (options && options.transaction) || undefined;

        const houses = await db.houses.findAll({
            where: {
                id: {
                    [Op.in]: ids,
                },
            },
            transaction,
        });

        await db.sequelize.transaction(async (transaction) => {
            for (const record of houses) {
                await record.update(
                    {deletedBy: currentUser.id},
                    {transaction}
                );
            }
            for (const record of houses) {
                await record.destroy({transaction});
            }
        });

        return houses;
    }

    static async remove(id, options) {
        const currentUser = (options && options.currentUser) || {id: null};
        const transaction = (options && options.transaction) || undefined;

        const houses = await db.houses.findByPk(id, options);

        await houses.update({
            deletedBy: currentUser.id
        }, {
            transaction,
        });

        await houses.destroy({
            transaction
        });

        return houses;
    }

    static async findBy(where, options) {
        const transaction = (options && options.transaction) || undefined;

        const houses = await db.houses.findOne(
            { where },
            { transaction },
        );

        if (!houses) {
            return houses;
        }

        const output = houses.get({plain: true});

        return output;
    }

    static async findAll(filter, options) {
        const limit = filter.limit || 0;
        let offset = 0;
        let where = {};
        const currentPage = +filter.page;

        const user = (options && options.currentUser) || null;

        offset = currentPage * limit;

        const orderBy = null;

        const transaction = (options && options.transaction) || undefined;

        let include = [];

        if (filter) {
            if (filter.id) {
                where = {
                    ...where,
                    ['id']: Utils.uuid(filter.id),
                };
            }

                if (filter.house_number) {
                    where = {
                        ...where,
                        [Op.and]: Utils.ilike(
                            'houses',
                            'house_number',
                            filter.house_number,
                        ),
                    };
                }

                if (filter.owner_name) {
                    where = {
                        ...where,
                        [Op.and]: Utils.ilike(
                            'houses',
                            'owner_name',
                            filter.owner_name,
                        ),
                    };
                }

                if (filter.address) {
                    where = {
                        ...where,
                        [Op.and]: Utils.ilike(
                            'houses',
                            'address',
                            filter.address,
                        ),
                    };
                }

            if (filter.priceRange) {
                const [start, end] = filter.priceRange;

                if (start !== undefined && start !== null && start !== '') {
                    where = {
                        ...where,
                    price: {
                    ...where.price,
                            [Op.gte]: start,
                    },
                };
                }

                if (end !== undefined && end !== null && end !== '') {
                    where = {
                        ...where,
                    price: {
                    ...where.price,
                            [Op.lte]: end,
                    },
                };
                }
            }

            if (filter.active !== undefined) {
                where = {
                    ...where,
                    active: filter.active === true || filter.active === 'true'
                };
            }

            if (filter.approved) {
                where = {
                    ...where,
                approved: filter.approved,
            };
            }

            if (filter.createdAtRange) {
                const [start, end] = filter.createdAtRange;

                if (start !== undefined && start !== null && start !== '') {
                    where = {
                        ...where,
                        ['createdAt']: {
                            ...where.createdAt,
                            [Op.gte]: start,
                        },
                    };
                }

                if (end !== undefined && end !== null && end !== '') {
                    where = {
                        ...where,
                        ['createdAt']: {
                            ...where.createdAt,
                            [Op.lte]: end,
                        },
                    };
                }
            }
        }

        const queryOptions = {
            where,
            include,
            distinct: true,
            order: filter.field && filter.sort
                ? [[filter.field, filter.sort]]
                : [['createdAt', 'desc']],
            transaction: options?.transaction,
            logging: console.log
        };

        if (!options?.countOnly) {
            queryOptions.limit = limit ? Number(limit) : undefined;
            queryOptions.offset = offset ? Number(offset) : undefined;
        }

        try {
            const { rows, count } = await db.houses.findAndCountAll(queryOptions);

            return {
                rows: options?.countOnly ? [] : rows,
                count: count
            };
        } catch (error) {
            console.error('Error executing query:', error);
            throw error;
        }
    }

    static async findAllAutocomplete(query, limit, offset) {
        let where = {};

        if (query) {
            where = {
                [Op.or]: [
                    { ['id']: Utils.uuid(query) },
                    Utils.ilike(
                        'houses',
                        'house_number',
                        query,
                    ),
                ],
            };
        }

        const records = await db.houses.findAll({
            attributes: [ 'id', 'house_number' ],
            where,
            limit: limit ? Number(limit) : undefined,
            offset: offset ? Number(offset) : undefined,
            orderBy: [['house_number', 'ASC']],
        });

        return records.map((record) => ({
            id: record.id,
            label: record.house_number,
        }));
    }

};

