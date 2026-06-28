import { Request, Response, NextFunction } from "express";
import { HttpResponse } from "@shared/http/response";
import { ngoService } from "../../internal/ngo/ngo.service";

export const ngoStatsController = {
  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const [programs, events, stories, partners] = await Promise.all([
        ngoService.list(req.org!.id, "programs"),
        ngoService.list(req.org!.id, "events"),
        ngoService.list(req.org!.id, "stories"),
        ngoService.list(req.org!.id, "partners"),
      ]);

      // Derive stats from NGO content data
      const getNum = (data: any, key: string) => {
        const match = (data?.[key] || "").toString().match(/([\d,]+)/);
        return match ? parseInt(match[1].replace(/,/g, ""), 10) : 0;
      };

      const stats = {
        childrenSupported:
          getNum(programs[0]?.data, "impact") ||
          getNum(programs[1]?.data, "impact") ||
          0,
        mealsDistributed:
          getNum(
            programs.find((p: any) => p.data?.category === "humanitarian")
              ?.data,
            "impact",
          ) || 0,
        youthReached:
          getNum(
            programs.find((p: any) => p.data?.category === "youth")?.data,
            "impact",
          ) || 0,
        communitiesImpacted: 15,
        programsCount: programs.length,
        eventsCount: events.length,
        storiesCount: stories.length,
        partnersCount: (partners[0]?.data as any)
          ? ((partners[0].data as any).corporate?.length || 0) +
            ((partners[0].data as any).international?.length || 0) +
            ((partners[0].data as any).local?.length || 0)
          : 0,
      };

      return HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },
};
