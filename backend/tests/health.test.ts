import request from 'supertest';
import { app } from '../src/app';
import * as database from '../src/config/database';

describe('Health & Error Handling Middleware', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('GET /api/health returns 200 when database is connected', async () => {
    jest.spyOn(database, 'checkDatabaseHealth').mockResolvedValueOnce(true);

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: 'Service is healthy',
      data: {
        status: 'ok',
        database: 'connected',
      },
    });
  });

  it('GET /api/health returns 503 when database is unavailable', async () => {
    jest.spyOn(database, 'checkDatabaseHealth').mockResolvedValueOnce(false);

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
    });
  });

  it('returns 404 JSON payload for unknown routes', async () => {
    const response = await request(app).get('/api/nonexistent-route');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      code: 'ROUTE_NOT_FOUND',
    });
  });
});
