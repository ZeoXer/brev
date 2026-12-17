import pg from 'pg';
import {
  DEFAULT_EQUIPMENT,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  buildSeedBeansAndBrews,
} from './seed.mjs';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export function rowToBean(r) {
  return {
    id: r.id,
    name: r.name,
    roaster: r.roaster,
    origin: r.origin,
    region: r.region ?? undefined,
    variety: r.variety ?? undefined,
    process: r.process,
    roastLevel: r.roast_level,
    roastDate: r.roast_date,
    weightGrams: Number(r.weight_grams),
    remainingGrams: Number(r.remaining_grams),
    price: r.price != null ? Number(r.price) : undefined,
    officialNotes: Array.isArray(r.official_notes) ? r.official_notes : [],
    bagColor: r.bag_color ?? undefined,
    archived: Boolean(r.archived),
    notes: r.notes ?? undefined,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

export function rowToBrew(r) {
  return {
    id: r.id,
    beanId: r.bean_id,
    brewedAt: r.brewed_at instanceof Date ? r.brewed_at.toISOString() : String(r.brewed_at),
    grinderName: r.grinder_name,
    grindSetting: r.grind_setting,
    dripperName: r.dripper_name,
    coffeeGrams: Number(r.coffee_grams),
    totalWaterGrams: Number(r.total_water_grams),
    waterTempC: Number(r.water_temp_c),
    totalTimeSeconds: Number(r.total_time_seconds),
    steps: Array.isArray(r.steps) ? r.steps : [],
    flavors: Array.isArray(r.flavors) ? r.flavors : [],
    ratings: r.ratings ?? { acidity: 3, sweetness: 3, body: 3, bitterness: 2, aftertaste: 3, balance: 3 },
    overallScore: Number(r.overall_score),
    notes: r.notes ?? '',
    templateUsed: r.template_used ?? undefined,
  };
}

export function rowToTemplate(r) {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? '',
    dripperName: r.dripper_name ?? undefined,
    coffeeGrams: Number(r.coffee_grams),
    totalWaterGrams: Number(r.total_water_grams),
    waterTempC: Number(r.water_temp_c),
    totalTimeSeconds: Number(r.total_time_seconds),
    steps: Array.isArray(r.steps) ? r.steps : [],
    isBuiltIn: Boolean(r.is_built_in),
  };
}

export function rowToEquipment(r) {
  return {
    id: r.id,
    type: r.type,
    name: r.name,
    scaleType: r.scale_type ?? undefined,
    notes: r.notes ?? undefined,
  };
}

export async function insertBean(client, b) {
  await client.query(
    `INSERT INTO beans (
      id, name, roaster, origin, region, variety, process, roast_level,
      roast_date, weight_grams, remaining_grams, price, official_notes,
      bag_color, archived, notes, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      roaster = EXCLUDED.roaster,
      origin = EXCLUDED.origin,
      region = EXCLUDED.region,
      variety = EXCLUDED.variety,
      process = EXCLUDED.process,
      roast_level = EXCLUDED.roast_level,
      roast_date = EXCLUDED.roast_date,
      weight_grams = EXCLUDED.weight_grams,
      remaining_grams = EXCLUDED.remaining_grams,
      price = EXCLUDED.price,
      official_notes = EXCLUDED.official_notes,
      bag_color = EXCLUDED.bag_color,
      archived = EXCLUDED.archived,
      notes = EXCLUDED.notes`,
    [
      b.id,
      b.name,
      b.roaster,
      b.origin,
      b.region ?? null,
      b.variety ?? null,
      b.process,
      b.roastLevel,
      b.roastDate,
      b.weightGrams,
      b.remainingGrams,
      b.price ?? null,
      JSON.stringify(b.officialNotes ?? []),
      b.bagColor ?? null,
      Boolean(b.archived),
      b.notes ?? null,
      b.createdAt ?? new Date().toISOString(),
    ]
  );
}

export async function insertBrew(client, br) {
  await client.query(
    `INSERT INTO brews (
      id, bean_id, brewed_at, grinder_name, grind_setting, dripper_name,
      coffee_grams, total_water_grams, water_temp_c, total_time_seconds,
      steps, flavors, ratings, overall_score, notes, template_used
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    ON CONFLICT (id) DO NOTHING`,
    [
      br.id,
      br.beanId,
      br.brewedAt ?? new Date().toISOString(),
      br.grinderName,
      br.grindSetting ?? '',
      br.dripperName,
      br.coffeeGrams,
      br.totalWaterGrams,
      br.waterTempC,
      br.totalTimeSeconds,
      JSON.stringify(br.steps ?? []),
      JSON.stringify(br.flavors ?? []),
      JSON.stringify(br.ratings ?? {}),
      br.overallScore,
      br.notes ?? '',
      br.templateUsed ?? null,
    ]
  );
}

export async function insertTemplate(client, t) {
  await client.query(
    `INSERT INTO templates (
      id, name, description, dripper_name, coffee_grams, total_water_grams,
      water_temp_c, total_time_seconds, steps, is_built_in
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      description = EXCLUDED.description,
      dripper_name = EXCLUDED.dripper_name,
      coffee_grams = EXCLUDED.coffee_grams,
      total_water_grams = EXCLUDED.total_water_grams,
      water_temp_c = EXCLUDED.water_temp_c,
      total_time_seconds = EXCLUDED.total_time_seconds,
      steps = EXCLUDED.steps,
      is_built_in = EXCLUDED.is_built_in`,
    [
      t.id,
      t.name,
      t.description ?? '',
      t.dripperName ?? null,
      t.coffeeGrams,
      t.totalWaterGrams,
      t.waterTempC,
      t.totalTimeSeconds,
      JSON.stringify(t.steps ?? []),
      Boolean(t.isBuiltIn),
    ]
  );
}

export async function insertEquipment(client, e) {
  await client.query(
    `INSERT INTO equipment (id, type, name, scale_type, notes)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (id) DO NOTHING`,
    [e.id, e.type, e.name, e.scaleType ?? null, e.notes ?? null]
  );
}

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS beans (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        roaster TEXT NOT NULL,
        origin TEXT NOT NULL,
        region TEXT,
        variety TEXT,
        process TEXT NOT NULL,
        roast_level TEXT NOT NULL,
        roast_date TEXT NOT NULL,
        weight_grams NUMERIC NOT NULL DEFAULT 227,
        remaining_grams NUMERIC NOT NULL DEFAULT 227,
        price NUMERIC,
        official_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
        bag_color TEXT,
        archived BOOLEAN NOT NULL DEFAULT FALSE,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE beans ADD COLUMN IF NOT EXISTS bag_color TEXT;

      CREATE TABLE IF NOT EXISTS brews (
        id TEXT PRIMARY KEY,
        bean_id TEXT NOT NULL REFERENCES beans(id) ON DELETE CASCADE,
        brewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        grinder_name TEXT NOT NULL,
        grind_setting TEXT NOT NULL DEFAULT '',
        dripper_name TEXT NOT NULL,
        coffee_grams NUMERIC NOT NULL,
        total_water_grams NUMERIC NOT NULL,
        water_temp_c NUMERIC NOT NULL,
        total_time_seconds INTEGER NOT NULL,
        steps JSONB NOT NULL DEFAULT '[]'::jsonb,
        flavors JSONB NOT NULL DEFAULT '[]'::jsonb,
        ratings JSONB NOT NULL DEFAULT '{}'::jsonb,
        overall_score NUMERIC NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        template_used TEXT
      );

      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        dripper_name TEXT,
        coffee_grams NUMERIC NOT NULL,
        total_water_grams NUMERIC NOT NULL,
        water_temp_c NUMERIC NOT NULL,
        total_time_seconds INTEGER NOT NULL,
        steps JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_built_in BOOLEAN NOT NULL DEFAULT FALSE
      );

      CREATE TABLE IF NOT EXISTS equipment (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        scale_type TEXT,
        notes TEXT
      );

      ALTER TABLE equipment ADD COLUMN IF NOT EXISTS scale_type TEXT;

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL
      );
    `);

    // Seed once if database has never been initialized
    const initCheck = await client.query(
      `SELECT value FROM settings WHERE key = 'initialized'`
    );
    if (initCheck.rowCount === 0) {
      await client.query('BEGIN');
      const { beans, brews } = buildSeedBeansAndBrews();
      for (const b of beans) await insertBean(client, b);
      for (const br of brews) await insertBrew(client, br);
      for (const t of DEFAULT_TEMPLATES) await insertTemplate(client, t);
      for (const eq of DEFAULT_EQUIPMENT) await insertEquipment(client, eq);
      await client.query(
        `INSERT INTO settings (key, value) VALUES ('app_settings', $1::jsonb)
         ON CONFLICT (key) DO NOTHING`,
        [JSON.stringify(DEFAULT_SETTINGS)]
      );
      await client.query(
        `INSERT INTO settings (key, value) VALUES ('initialized', 'true'::jsonb)`
      );
      await client.query('COMMIT');
      console.log('[brev-server] Initialized PostgreSQL schema with seed data.');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function getFullState() {
  const [beansRes, brewsRes, tplRes, eqRes, settingsRes] = await Promise.all([
    pool.query(`SELECT * FROM beans ORDER BY created_at DESC`),
    pool.query(`SELECT * FROM brews ORDER BY brewed_at DESC`),
    pool.query(`SELECT * FROM templates`),
    pool.query(`SELECT * FROM equipment`),
    pool.query(`SELECT value FROM settings WHERE key = 'app_settings'`),
  ]);

  const savedSettings = settingsRes.rows[0]?.value ?? {};
  return {
    version: 1,
    beans: beansRes.rows.map(rowToBean),
    brews: brewsRes.rows.map(rowToBrew),
    templates: tplRes.rows.map(rowToTemplate),
    equipment: eqRes.rows.map(rowToEquipment),
    settings: {
      ...DEFAULT_SETTINGS,
      ...savedSettings,
    },
  };
}
