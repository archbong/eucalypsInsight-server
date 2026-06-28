import { z } from "zod";
import { AuditAction } from "@prisma/client";


export const getLogsSchema = z.object({
    action: z.enum(AuditAction).optional().openapi({ 
      example: Object.values(AuditAction)[0], // Grabs the first enum value as an example
      description: "Filter by the type of action performed" 
    }),
    entity: z.string().optional().openapi({ 
      example: "inventory", 
      description: "Filter by the entity name (e.g., 'user', 'order')" 
    }),
    userId: z.string().optional().openapi({ 
      example: "user_123456", 
      description: "Filter logs for a specific user ID" 
    }),
    from:   z.coerce.date().optional().openapi({ 
      example: "2024-01-01T00:00:00Z", 
      description: "Start date for the log range" 
    }),
    to:     z.coerce.date().optional().openapi({ 
      example: "2024-12-31T23:59:59Z", 
      description: "End date for the log range" 
    }),
    page:   z.coerce.number().min(1).default(1).openapi({ 
      example: 1, 
      description: "The page number for pagination" 
    }),
    limit:  z.coerce.number().min(1).max(100).default(20).openapi({ 
      example: 20, 
      description: "Number of logs per page (max 100)" 
    }),
}).openapi("GetLogsRequest");

export type GetLogsInput = z.infer<typeof getLogsSchema>;