import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtUser } from '../auth/types/jwt-user';
import { ShareVideoDto } from './dto/share-video.dto';
import { VideosService } from './videos.service';

@Controller('videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  share(@Body() dto: ShareVideoDto, @CurrentUser() user: JwtUser) {
    return this.videosService.share(dto, user);
  }

  @Get()
  list() {
    return this.videosService.findAll();
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.videosService.findOne(id);
  }
}
