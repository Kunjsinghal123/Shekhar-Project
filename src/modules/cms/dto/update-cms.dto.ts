import { IsOptional, IsString, MaxLength, Matches } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCmsDto {
  @ApiPropertyOptional() @IsOptional()
  @Transform(({ value }) => typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined)
  @IsString() @MaxLength(150)
  title?: string;

  @ApiPropertyOptional() @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return undefined;
    const t = value.trim().toLowerCase();
    if (!t) return undefined;
    return t.replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  })
  @IsString() @MaxLength(150)
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug must contain only lowercase letters, numbers and hyphens' })
  slug?: string;

  @ApiPropertyOptional() @IsOptional()
  @Transform(({ value }) => typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined)
  @IsString() @MaxLength(20000)
  content?: string;
}