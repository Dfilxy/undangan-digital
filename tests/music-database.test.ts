import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { DEFAULT_MUSIC } from '../src/lib/music'

test('PostgreSQL migrations protect draft playback, staging uploads, and referenced tracks', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create schema storage;
      grant usage on schema auth, storage to anon, authenticated;
      create function auth.jwt() returns jsonb language sql stable as
        $$ select coalesce(nullif(current_setting('app.test_jwt', true), ''), '{}')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
      create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1, '/') $$;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
      create table storage.objects(bucket_id text,name text);
      alter table storage.objects enable row level security;
      grant select, insert, delete on storage.objects to anon, authenticated;
    `)
    for (const file of (await readdir('supabase/migrations')).sort()) {
      await db.exec(await readFile('supabase/migrations/' + file, 'utf8'))
    }
    const user = '083c0b9e-4399-4f4d-8bc2-e5726bcb7334'
    const track = '701bec58-4d30-49e1-a17d-4609b53a651d'
    const path = 'staging/' + user + '/' + track
    const invitation = { slug: 'test-pasangan', title: 'Test', bride: 'A', groom: 'B',
      wedding_date: '2027-02-01', greeting: '', venue: '', template: 'royal-elegance', status: 'draft' }
    await db.query("insert into music_library (id,title,storage_path,mime_type,duration_seconds,file_size) values ($1,'Test','tracks/example','audio/wav',120,500)", [track])
    const save = 'select save_invitation($1,$2::jsonb,$3::jsonb) as id'
    const enabled = { ...DEFAULT_MUSIC, music_id: track, enabled: true, start_time: 8, volume: 45 }
    await db.exec('set role authenticated')
    await assert.rejects(db.query(save, [null, invitation, enabled]), /Forbidden/)
    assert.equal((await db.query('select * from music_library')).rows.length, 0)
    await assert.rejects(db.query("insert into storage.objects values ('wedding-music',$1)", [path]), /row-level security/)
    await db.query("select set_config('app.test_jwt',$1,false)", [JSON.stringify({ sub: user, app_metadata: { role: 'superadmin' } })])
    await db.query("insert into storage.objects values ('wedding-music',$1)", [path])
    await assert.rejects(db.query("insert into storage.objects values ('wedding-music','tracks/bypass')"), /row-level security/)
    const { rows: [{ id }] } = await db.query<{ id: string }>(save, [null, invitation, enabled])
    const { rows: [{ id: secondId }] } = await db.query<{ id: string }>(save, [
      null, { ...invitation, slug: 'test-pasangan-kedua' }, { ...enabled, volume: 12 },
    ])
    await db.exec('reset role; set role anon')
    assert.equal((await db.query('select * from storage.objects')).rows.length, 0)
    await assert.rejects(db.query('select * from music_library'), /permission denied/)
    assert.equal((await db.query('select * from invitations')).rows.length, 0)
    assert.deepEqual((await db.query("select published_music('test-pasangan') as audio")).rows, [{ audio: null }])
    await db.exec('reset role; set role authenticated')
    await db.query(save, [id, { ...invitation, status: 'published' }, enabled])
    await db.exec('reset role; set role anon')
    const publicMusic = await db.query<{ audio: Record<string, unknown> }>("select published_music('test-pasangan') as audio")
    assert.equal(publicMusic.rows[0].audio.music_id, track)
    assert.equal(publicMusic.rows[0].audio.start_time, 8)
    assert.equal(publicMusic.rows[0].audio.volume, 45)
    assert.equal(publicMusic.rows[0].audio.stored, true)
    assert.equal('storage_path' in publicMusic.rows[0].audio, false)
    await db.exec('reset role')
    await assert.rejects(db.query('delete from music_library where id=$1', [track]), /foreign key/)
    await db.exec('set role authenticated')
    await db.query(save, [id, invitation, DEFAULT_MUSIC])
    await db.exec('reset role')
    await assert.rejects(db.query('delete from music_library where id=$1', [track]), /foreign key/)
    await db.exec('set role authenticated')
    await db.query('delete from invitations where id=$1', [secondId])
    await db.exec('reset role')
    assert.equal((await db.query('delete from music_library where id=$1 returning id', [track])).rows.length, 1)
    assert.deepEqual((await db.query("select published_music('test-pasangan') as audio")).rows, [{ audio: null }])
  } finally {
    await db.close()
  }
})
