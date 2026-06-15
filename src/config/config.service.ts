import { Injectable } from '@nestjs/common';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

export interface Settings {
  keywords: string[];
  forwardImages: boolean;
  sourceChannels: string[];
  destChannel: string;
}

@Injectable()
export class ConfigService {
  readonly apiId = parseInt(process.env.API_ID, 10);
  readonly apiHash = process.env.API_HASH;
  readonly dbPath = process.env.DB_PATH || '/app/data/forwarded.db';
  readonly port = parseInt(process.env.PORT || '3000', 10);

  private session = process.env.SESSION || '';
  private keywords: string[] = [];
  private forwardImages = true;
  private _sourceChannels: string[] = process.env.SOURCE_CHANNEL
    ? process.env.SOURCE_CHANNEL.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  private _destChannel = process.env.DEST_CHANNEL || '';

  get sourceChannels() { return this._sourceChannels; }
  get destChannel() { return this._destChannel; }

  private get settingsPath() {
    return path.join(path.dirname(this.dbPath), 'settings.json');
  }

  init() {
    let saved: Partial<Settings> = {};
    try {
      if (fs.existsSync(this.settingsPath)) {
        saved = JSON.parse(fs.readFileSync(this.settingsPath, 'utf8'));
      }
    } catch {}

    this.keywords = saved.keywords ?? (process.env.KEYWORDS
      ? process.env.KEYWORDS.split(',').map(k => k.trim().toLowerCase()).filter(Boolean)
      : []);
    this.forwardImages = saved.forwardImages ?? (process.env.FORWARD_IMAGES !== 'false');
    if (saved.sourceChannels?.length) this._sourceChannels = saved.sourceChannels;
    if (saved.destChannel) this._destChannel = saved.destChannel;
  }

  getSession() { return this.session; }
  setSession(s: string) { this.session = s; }

  getSettings(): Settings {
    return {
      keywords: this.keywords,
      forwardImages: this.forwardImages,
      sourceChannels: this._sourceChannels,
      destChannel: this._destChannel,
    };
  }

  updateSettings(settings: Partial<Settings>) {
    if (settings.keywords !== undefined) this.keywords = settings.keywords;
    if (settings.forwardImages !== undefined) this.forwardImages = settings.forwardImages;
    if (settings.sourceChannels !== undefined) this._sourceChannels = settings.sourceChannels;
    if (settings.destChannel !== undefined) this._destChannel = settings.destChannel;

    const dir = path.dirname(this.settingsPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(this.settingsPath, JSON.stringify(this.getSettings(), null, 2));
  }
}
