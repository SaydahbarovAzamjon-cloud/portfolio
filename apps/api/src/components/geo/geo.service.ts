import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, stat, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reader, type AsnResponse, type CityResponse } from 'maxmind';
import { setGeoDatabases } from '../../libs/geo';

/** Free DB-IP Lite databases (CC BY 4.0), a new edition on the 1st of every month. */
const DATABASES = ['city', 'asn'] as const;
type Database = (typeof DATABASES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12" for a date (UTC). */
const editionOf = (date: Date): string => date.toISOString().slice(0, 7);

/**
 * Keeps the IP → location databases on disk and fresh.
 * Checks once a day; downloads only when this month's edition is newer than the file.
 * A failed download keeps the old database working.
 */
@Injectable()
export class GeoService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(GeoService.name);
  private readonly dir: string;
  private timer?: NodeJS.Timeout;

  constructor(config: ConfigService) {
    this.dir = resolve(config.getOrThrow<string>('GEO_DIR'));
  }

  public onApplicationBootstrap(): void {
    // does not delay startup: locations are "Unknown" until the first load
    void this.refresh();
    this.timer = setInterval(() => void this.refresh(), DAY_MS);
    this.timer.unref();
  }

  public onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  private async refresh(): Promise<void> {
    await mkdir(this.dir, { recursive: true }).catch(() => undefined);
    const [city, asn] = await Promise.all(
      DATABASES.map((name) => this.loadFresh(name)),
    );
    setGeoDatabases(
      city as Reader<CityResponse> | null,
      asn as Reader<AsnResponse> | null,
    );
  }

  /** The database from disk, downloading this month's edition first if the file is older. */
  private async loadFresh(
    name: Database,
  ): Promise<Reader<CityResponse | AsnResponse> | null> {
    const file = join(this.dir, `dbip-${name}-lite.mmdb`);
    const modified = await stat(file)
      .then((info) => info.mtime)
      .catch(() => null);

    if (!modified || editionOf(modified) < editionOf(new Date())) {
      await this.download(name, file);
    }
    try {
      return new Reader(await readFile(file));
    } catch (err) {
      this.logger.error(`load ${name}: ${(err as Error).message}`);
      return null;
    }
  }

  /** Downloads this month's edition (or last month's, early on the 1st) into place. */
  private async download(name: Database, file: string): Promise<void> {
    const now = new Date();
    const lastMonth = new Date(now.getTime() - 15 * DAY_MS);
    const temp = `${file}.download`;

    for (const edition of [editionOf(now), editionOf(lastMonth)]) {
      const url = `https://download.db-ip.com/free/dbip-${name}-lite-${edition}.mmdb.gz`;
      try {
        const response = await fetch(url);
        if (!response.ok || !response.body) continue;
        await pipeline(
          Readable.fromWeb(response.body as ReadableStream),
          createGunzip(),
          createWriteStream(temp),
        );
        new Reader(await readFile(temp)); // throws if the file is broken
        await rename(temp, file);
        this.logger.log(`${name} database updated (${edition})`);
        return;
      } catch (err) {
        this.logger.error(
          `download ${name} ${edition}: ${(err as Error).message}`,
        );
        await unlink(temp).catch(() => undefined);
      }
    }
  }
}
