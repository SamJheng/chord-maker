import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  SONG_SORT_FIELDS,
  type ListSongsQuery,
  type SongSortField,
  type SongSortOrder,
} from 'shared';

export class ListSongsQueryDto implements ListSongsQuery {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsIn(SONG_SORT_FIELDS)
  sort?: SongSortField;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsIn(['ASC', 'DESC'])
  order?: SongSortOrder;
}
