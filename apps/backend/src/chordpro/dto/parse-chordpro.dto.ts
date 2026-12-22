import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import type { ParseChordProDto as IParseChordProDto } from 'shared';

export class ParseChordProDto implements IParseChordProDto {
  @IsString()
  @IsNotEmpty()
  content!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(-12)
  @Max(12)
  transpose?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(12)
  capo?: number | null;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  applyCapo?: boolean;
}
