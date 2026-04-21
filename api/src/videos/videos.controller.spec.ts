import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VideosService } from './videos.service';
import { VideosController } from './videos.controller';
import type { JwtUser } from '../auth/types/jwt-user';

describe('VideosController', () => {
  let controller: VideosController;
  let videosService: jest.Mocked<
    Pick<VideosService, 'share' | 'findAll' | 'findOne'>
  >;

  beforeEach(async () => {
    videosService = {
      share: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VideosController],
      providers: [{ provide: VideosService, useValue: videosService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(VideosController);
  });

  it('share delegates to VideosService', async () => {
    const dto = { url: 'https://youtu.be/dQw4w9WgXcQ' };
    const user: JwtUser = { userId: 'u1', email: 'a@b.com' };
    const out = {
      id: '1',
      youtubeVideoId: 'x',
      title: 't',
      description: '',
      sharedByEmail: 'a@b.com',
      createdAt: '',
    };
    videosService.share.mockResolvedValue(out);

    await expect(controller.share(dto, user)).resolves.toEqual(out);
    expect(videosService.share).toHaveBeenCalledWith(dto, user);
  });

  it('list delegates to findAll', async () => {
    videosService.findAll.mockResolvedValue([]);
    await expect(controller.list()).resolves.toEqual([]);
  });

  it('one delegates to findOne', async () => {
    const v = {
      id: 'id1',
      youtubeVideoId: 'vid',
      title: 'T',
      description: '',
      sharedByEmail: 'e@e.com',
      createdAt: '2020-01-01T00:00:00.000Z',
    };
    videosService.findOne.mockResolvedValue(v);

    await expect(controller.one('id1')).resolves.toEqual(v);
    expect(videosService.findOne).toHaveBeenCalledWith('id1');
  });
});
