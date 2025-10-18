import { Client } from '@elastic/elasticsearch';
import dotenv from 'dotenv';
dotenv.config();
const ELASTIC_URL = process.env.ELASTIC_URL || 'http://localhost:9200';
const INDEX = process.env.ELASTIC_INDEX || 'emails';
export const client = new Client({ node: ELASTIC_URL });

export async function initElastic() {
  const exists = await client.indices.exists({ index: INDEX });
  if(!exists) {
    await client.indices.create({
      index: INDEX,
      body: {
        mappings: {
          properties: {
            subject: { type: 'text' },
            from: { type: 'text' },
            to: { type: 'text' },
            date: { type: 'date' },
            body: { type: 'text' },
            folder: { type: 'keyword' },
            account: { type: 'keyword' },
            label: { type: 'keyword' }
          }
        }
      }
    });
    console.log('Created index', INDEX);
  } else {
    console.log('Index exists:', INDEX);
  }
}

export async function indexEmail(doc: any) {
  await client.index({
    index: INDEX,
    document: doc
  });
}

export async function searchEmails(q?: string, folder?: string, account?: string) {
  const must: any[] = [];
  if(q) {
    must.push({
      multi_match: {
        query: q,
        fields: ["subject^3","body","from","to"]
      }
    });
  } else {
    must.push({ match_all: {} });
  }
  if(folder) must.push({ term: { folder }});
  if(account) must.push({ term: { account }});

  const resp = await client.search({
    index: INDEX,
    query: {
      bool: { must }
    },
    size: 50
  });

  return resp.hits.hits.map(h=>({ id: h._id, ...h._source }));
}
