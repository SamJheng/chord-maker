import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  ListSongsQuery,
  Song as ISong,
  SongSortField,
  SongSummary,
} from 'shared';
import { ChordProService } from '../chordpro/chordpro.service';
import { Song } from './song.entity';
import { CreateSongDto } from './dto/create-song.dto';
import { UpdateSongDto } from './dto/update-song.dto';

const SORT_COLUMNS: Record<SongSortField, string> = {
  createdAt: 'song.createdAt',
  updatedAt: 'song.updatedAt',
  title: 'song.title',
  artist: 'song.artist',
  key: 'song.key',
  bpm: 'song.bpm',
};

@Injectable()
export class SongsService {
  constructor(
    @InjectRepository(Song)
    private readonly songsRepository: Repository<Song>,
    private readonly chordProService: ChordProService,
  ) {}

  /** 取得所有歌譜（精簡版，不含 content） */
  async findAll(query: ListSongsQuery = {}): Promise<SongSummary[]> {
    const sort = query.sort ?? 'createdAt';
    const order = query.order ?? 'DESC';
    const qb = this.songsRepository
      .createQueryBuilder('song')
      .select([
        'song.id',
        'song.title',
        'song.artist',
        'song.key',
        'song.bpm',
        'song.createdAt',
        'song.updatedAt',
      ]);

    const keyword = query.q?.trim();
    if (keyword) {
      qb.andWhere(
        '(song.title ILIKE :q OR song.artist ILIKE :q OR song.key ILIKE :q OR song.content ILIKE :q)',
        { q: `%${keyword}%` },
      );
    }

    qb.orderBy(SORT_COLUMNS[sort], order);
    const songs = await qb.getMany();
    return songs.map((song) => this.toSongSummary(song));
  }

  /** 取得單首歌譜（含完整 content） */
  async findOne(id: string): Promise<ISong> {
    const song = await this.songsRepository.findOne({ where: { id } });
    if (!song) throw new NotFoundException(`找不到歌譜 id=${id}`);
    return this.toSong(song);
  }

  /** 建立歌譜 */
  async create(dto: CreateSongDto): Promise<ISong> {
    const synced = this.chordProService.syncMetadata(dto.content, dto);
    const song = this.songsRepository.create({
      ...dto,
      title: synced.title || dto.title,
      artist: synced.artist,
      key: synced.key,
      bpm: synced.bpm,
      content: synced.content,
    });
    const saved = await this.songsRepository.save(song);
    return this.toSong(saved);
  }

  /** 更新歌譜 */
  async update(id: string, dto: UpdateSongDto): Promise<ISong> {
    const song = await this.songsRepository.findOne({ where: { id } });
    if (!song) throw new NotFoundException(`找不到歌譜 id=${id}`);
    Object.assign(song, dto);

    const synced = this.chordProService.syncMetadata(song.content, {
      title: song.title,
      artist: song.artist,
      key: song.key,
      bpm: song.bpm,
    });
    song.title = synced.title || song.title;
    song.artist = synced.artist ?? song.artist;
    song.key = synced.key ?? song.key;
    song.bpm = synced.bpm ?? song.bpm;
    song.content = synced.content;

    const saved = await this.songsRepository.save(song);
    return this.toSong(saved);
  }

  /** 刪除歌譜 */
  async remove(id: string): Promise<void> {
    const song = await this.songsRepository.findOne({ where: { id } });
    if (!song) throw new NotFoundException(`找不到歌譜 id=${id}`);
    await this.songsRepository.remove(song);
  }

  // --- 私有轉換方法：Date → ISO string ---

  private toSong(song: Song): ISong {
    return {
      id: song.id,
      title: song.title,
      artist: song.artist,
      key: song.key,
      bpm: song.bpm,
      content: song.content,
      createdAt: song.createdAt.toISOString(),
      updatedAt: song.updatedAt.toISOString(),
    };
  }

  private toSongSummary(song: Song): SongSummary {
    return {
      id: song.id,
      title: song.title,
      artist: song.artist,
      key: song.key,
      bpm: song.bpm,
      createdAt: song.createdAt.toISOString(),
      updatedAt: song.updatedAt.toISOString(),
    };
  }
}
