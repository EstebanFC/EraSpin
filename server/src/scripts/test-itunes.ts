import { fetchTrackFromiTunes } from '../services/itunes.js';

async function test() {
  console.log('Testing iTunes API lookup for 321895212 (De Música Ligera)...');
  const track = await fetchTrackFromiTunes('321895212');
  console.log('Result:', track);
}

test();
