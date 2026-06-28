import { Request, Response, NextFunction } from "express";
import { warehouseService } from "./warehouse.service";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "./warehouse.validator";

export const warehouseController = {
  async createWarehouse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = createWarehouseSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }
    try {
      const warehouse = await warehouseService.createWarehouse(
        result.data,
        (req as any).org.id,
        req.auth!.userId,
      );
      res.status(201).json({ success: true, data: warehouse });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async getWarehouse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const warehouse = await warehouseService.getWarehouse(
        (req as any).org.id,
      );
      res.status(200).json({ success: true, data: warehouse });
    } catch (err: any) {
      res.status(404).json({ success: false, message: err.message });
    }
  },

  async updateWarehouse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = updateWarehouseSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }
    try {
      const warehouse = await warehouseService.updateWarehouse(
        (req as any).org.id,
        result.data,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: warehouse });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async getWarehouseStats(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const stats = await warehouseService.getWarehouseStats(
        (req as any).org.id,
      );
      res.status(200).json({ success: true, data: stats });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },
  async deleteWarehouse(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await warehouseService.deleteWarehouse(
        req.params.warehouseId as string,
        (req as any).org.id,
      );
      res.status(200).json({ success: true, message: "Warehouse deleted" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },
};
