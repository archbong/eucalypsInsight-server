export const successResponse = (data: any, meta?: any) => ({
  success: true,
  data,
  error: null,
  ...(meta ? { meta } : {}),
});

export const errorResponse = (
  code: string,
  message: string,
  details?: any,
) => ({
  success: false,
  data: null,
  error: {
    code,
    message,
    ...(details ? { details } : {}),
  },
});
