// Public Event Request Controller
import { Request, Response, NextFunction } from "express";
import { eventService } from "./event.service";
import { HttpResponse } from "@shared/http/response";

export var eventController = {
  create: function (req: Request, res: Response, next: NextFunction) {
    try {
      var data = req.body;
      if (!data.eventType || !data.name || !data.email) {
        return HttpResponse.badRequest(
          res,
          "eventType, name, and email are required",
        );
      }
      eventService
        .create(data, (req as any).org.id)
        .then(function (event) {
          return HttpResponse.created(res, event);
        })
        .catch(next);
    } catch (err) {
      next(err);
    }
  },
};
