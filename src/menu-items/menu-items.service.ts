
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';

@Injectable()
export class MenuItemsService {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  async create(data: any) {
    const {
      item_name,
      category,
      description,
      price,
      availability,
      availability_status,
    } = data;

    if (
      !item_name ||
      !category ||
      price === undefined ||
      price === null ||
      !Number.isFinite(Number(price))
    ) {
      throw new BadRequestException(
        'Valid item_name, category, and price are required',
      );
    }

    const finalAvailability =
      availability !== undefined
        ? Number(availability) === 1 ? 1 : 0
        : availability_status === 'Unavailable'
          ? 0
          : 1;

    const sql = `
      INSERT INTO menu_items
      (item_name, category, description, price, availability)
      VALUES (?, ?, ?, ?, ?)
    `;

    const [result]: any =
      await this.databaseService.getPool().execute(sql, [
        item_name.trim(),
        category.trim(),
        description || null,
        Number(price),
        finalAvailability,
      ]);

    return this.findOne(result.insertId);
  }

  async findAll() {
    const sql = `
      SELECT
        id AS item_id,
        item_name,
        category,
        description,
        price,
        availability,
        CASE
          WHEN availability = 1 THEN 'Available'
          ELSE 'Unavailable'
        END AS availability_status
      FROM menu_items
      ORDER BY id ASC
    `;

    const [rows]: any =
      await this.databaseService.getPool().execute(sql);

    return rows;
  }

  async findOne(id: number) {
    const sql = `
      SELECT
        id AS item_id,
        item_name,
        category,
        description,
        price,
        availability,
        CASE
          WHEN availability = 1 THEN 'Available'
          ELSE 'Unavailable'
        END AS availability_status
      FROM menu_items
      WHERE id = ?
      LIMIT 1
    `;

    const [rows]: any =
      await this.databaseService.getPool().execute(sql, [id]);

    if (!rows.length) {
      throw new NotFoundException('Menu item not found');
    }

    return rows[0];
  }

  async update(id: number, data: any) {
    await this.findOne(id);

    const updates: string[] = [];
    const values: any[] = [];

    const allowedFields = [
      'item_name',
      'category',
      'description',
      'price',
    ];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);

        values.push(
          field === 'price'
            ? Number(data[field])
            : data[field],
        );
      }
    }

    if (data.availability !== undefined) {
      updates.push('availability = ?');
      values.push(Number(data.availability) === 1 ? 1 : 0);
    } else if (data.availability_status !== undefined) {
      updates.push('availability = ?');
      values.push(
        data.availability_status === 'Available' ? 1 : 0,
      );
    }

    if (updates.length === 0) {
      throw new BadRequestException(
        'No fields provided for update',
      );
    }

    values.push(id);

    const sql = `
      UPDATE menu_items
      SET ${updates.join(', ')}
      WHERE id = ?
    `;

    await this.databaseService.getPool().execute(sql, values);

    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);

    const sql = `
      DELETE FROM menu_items
      WHERE id = ?
    `;

    await this.databaseService.getPool().execute(sql, [id]);

    return {
      message: 'Menu item deleted successfully',
    };
  }
}