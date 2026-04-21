import { IsString, MaxLength, MinLength } from 'class-validator';

/** Raw URL or bare 11-char YouTube id (validated in service). */
export class ShareVideoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  url: string;
}
