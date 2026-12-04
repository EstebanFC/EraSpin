import { pool } from '../config/db.js';
import fs from 'fs';
import path from 'path';

interface SongCandidate {
  term: string;
  year: number;
  slugs: string[];
}

const ENGLISH_CLASSICS: SongCandidate[] = [
  // ==========================================
  // MICHAEL JACKSON (KING OF POP)
  // ==========================================
  { term: 'Thriller Michael Jackson', year: 1982, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Beat It Michael Jackson', year: 1982, slugs: ['pop-internacional', 'rock-ingles', '80s-90s'] },
  { term: 'Smooth Criminal Michael Jackson', year: 1987, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Bad Michael Jackson', year: 1987, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'The Way You Make Me Feel Michael Jackson', year: 1987, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Man in the Mirror Michael Jackson', year: 1988, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Dirty Diana Michael Jackson', year: 1988, slugs: ['pop-internacional', 'rock-ingles', '80s-90s'] },
  { term: 'Black or White Michael Jackson', year: 1991, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Remember the Time Michael Jackson', year: 1992, slugs: ['pop-internacional', '80s-90s', 'hiphop-rnb'] },
  { term: 'Heal the World Michael Jackson', year: 1992, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Earth Song Michael Jackson', year: 1995, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'They Don\'t Care About Us Michael Jackson', year: 1996, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Don\'t Stop \'Til You Get Enough Michael Jackson', year: 1979, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Rock With You Michael Jackson', year: 1979, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Wanna Be Startin\' Somethin\' Michael Jackson', year: 1982, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Human Nature Michael Jackson', year: 1983, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'You Rock My World Michael Jackson', year: 2001, slugs: ['pop-internacional', 'hiphop-rnb'] },

  // ==========================================
  // 90s POP IN ENGLISH (ICONS & BOYBANDS)
  // ==========================================
  { term: 'I Want It That Way Backstreet Boys', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Everybody Backstreet\'s Back Backstreet Boys', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'As Long As You Love Me Backstreet Boys', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Quit Playing Games With My Heart Backstreet Boys', year: 1996, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Wannabe Spice Girls', year: 1996, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Say You\'ll Be There Spice Girls', year: 1996, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Stop Spice Girls', year: 1998, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Tearin\' Up My Heart NSYNC', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Bye Bye Bye NSYNC', year: 2000, slugs: ['pop-internacional'] },
  { term: 'It\'s Gonna Be Me NSYNC', year: 2000, slugs: ['pop-internacional'] },
  { term: 'Oops I Did It Again Britney Spears', year: 2000, slugs: ['pop-internacional'] },
  { term: 'You Drive Me Crazy Britney Spears', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Genie in a Bottle Christina Aguilera', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'What a Girl Wants Christina Aguilera', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Vogue Madonna', year: 1990, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Frozen Madonna', year: 1998, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Ray of Light Madonna', year: 1998, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'Fantasy Mariah Carey', year: 1995, slugs: ['pop-internacional', '80s-90s', 'hiphop-rnb'] },
  { term: 'Always Be My Baby Mariah Carey', year: 1996, slugs: ['pop-internacional', '80s-90s', 'hiphop-rnb'] },
  { term: 'Hero Mariah Carey', year: 1993, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'I Will Always Love You Whitney Houston', year: 1992, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'I Wanna Dance With Somebody Whitney Houston', year: 1987, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'My Heart Will Go On Celine Dion', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'It\'s All Coming Back to Me Now Celine Dion', year: 1996, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Believe Cher', year: 1998, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'Waterfalls TLC', year: 1995, slugs: ['pop-internacional', '80s-90s', 'hiphop-rnb'] },
  { term: 'No Scrubs TLC', year: 1999, slugs: ['pop-internacional', '80s-90s', 'hiphop-rnb'] },
  { term: 'The Sign Ace of Base', year: 1993, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'All That She Wants Ace of Base', year: 1992, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Barbie Girl Aqua', year: 1997, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'Mambo No 5 Lou Bega', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Livin\' la Vida Loca Ricky Martin', year: 1999, slugs: ['pop-internacional', '80s-90s', 'pop-latino'] },
  { term: 'Truly Madly Deeply Savage Garden', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Torn Natalie Imbruglia', year: 1997, slugs: ['pop-internacional', '80s-90s', 'rock-ingles'] },
  { term: 'Kiss Me Sixpence None the Richer', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Man I Feel Like a Woman Shania Twain', year: 1999, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'That Don\'t Impress Me Much Shania Twain', year: 1998, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'MMMBop Hanson', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Angels Robbie Williams', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Rock DJ Robbie Williams', year: 2000, slugs: ['pop-internacional'] },
  { term: 'Freedom 90 George Michael', year: 1990, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Careless Whisper George Michael', year: 1984, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Together Again Janet Jackson', year: 1997, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Kiss From a Rose Seal', year: 1994, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Save Tonight Eagle-Eye Cherry', year: 1997, slugs: ['pop-internacional', '80s-90s', 'rock-ingles'] },
  { term: 'Lovefool The Cardigans', year: 1996, slugs: ['pop-internacional', '80s-90s', 'indie-rock'] },
  { term: 'All Star Smash Mouth', year: 1999, slugs: ['pop-internacional', '80s-90s', 'rock-ingles'] },
  { term: 'Blue Da Ba Dee Eiffel 65', year: 1998, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'What Is Love Haddaway', year: 1993, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'Rhythm Is a Dancer Snap', year: 1992, slugs: ['pop-internacional', '80s-90s', 'electronica-edm'] },
  { term: 'Macarena Los del Rio', year: 1995, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'C\'est la Vie B Witched', year: 1998, slugs: ['pop-internacional', '80s-90s'] },
  { term: 'Wicked Game Chris Isaak', year: 1989, slugs: ['pop-internacional', '80s-90s', 'rock-ingles'] },
  { term: 'Nothing Compares 2 U Sinead O\'Connor', year: 1990, slugs: ['pop-internacional', '80s-90s'] },

  // ==========================================
  // 90s ENGLISH ROCK / GRUNGE / BRITPOP / ALT
  // ==========================================
  { term: 'Come As You Are Nirvana', year: 1991, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Lithium Nirvana', year: 1991, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Heart-Shaped Box Nirvana', year: 1993, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Alive Pearl Jam', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Even Flow Pearl Jam', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Jeremy Pearl Jam', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Black Pearl Jam', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Black Hole Sun Soundgarden', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Under the Bridge Red Hot Chili Peppers', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Californication Red Hot Chili Peppers', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Scar Tissue Red Hot Chili Peppers', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Otherside Red Hot Chili Peppers', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Give It Away Red Hot Chili Peppers', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Wonderwall Oasis', year: 1995, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Don\'t Look Back in Anger Oasis', year: 1995, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Champagne Supernova Oasis', year: 1995, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Song 2 Blur', year: 1997, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Creep Radiohead', year: 1992, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Karma Police Radiohead', year: 1997, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Basket Case Green Day', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'When I Come Around Green Day', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Good Riddance Time of Your Life Green Day', year: 1997, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Boulevard of Broken Dreams Green Day', year: 2004, slugs: ['rock-ingles'] },
  { term: 'American Idiot Green Day', year: 2004, slugs: ['rock-ingles'] },
  { term: 'Buddy Holly Weezer', year: 1994, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Say It Ain\'t So Weezer', year: 1994, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Zombie The Cranberries', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Linger The Cranberries', year: 1993, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Dreams The Cranberries', year: 1992, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Don\'t Speak No Doubt', year: 1995, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Just a Girl No Doubt', year: 1995, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Everlong Foo Fighters', year: 1997, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Learn to Fly Foo Fighters', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Losing My Religion R.E.M.', year: 1991, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Everybody Hurts R.E.M.', year: 1992, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Ironic Alanis Morissette', year: 1995, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'You Oughta Know Alanis Morissette', year: 1995, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Iris Goo Goo Dolls', year: 1998, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Bitter Sweet Symphony The Verve', year: 1997, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Crazy Aerosmith', year: 1993, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Cryin\' Aerosmith', year: 1993, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'I Don\'t Want to Miss a Thing Aerosmith', year: 1998, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Enter Sandman Metallica', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Nothing Else Matters Metallica', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'November Rain Guns N\' Roses', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Paradise City Guns N\' Roses', year: 1987, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Welcome to the Jungle Guns N\' Roses', year: 1987, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'All the Small Things Blink-182', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'What\'s My Age Again Blink-182', year: 1999, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Self Esteem The Offspring', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'The Kids Aren\'t Alright The Offspring', year: 1998, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Pretty Fly For a White Guy The Offspring', year: 1998, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Semi-Charmed Life Third Eye Blind', year: 1997, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'What\'s Up 4 Non Blondes', year: 1992, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Mr. Jones Counting Crows', year: 1993, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Two Princes Spin Doctors', year: 1991, slugs: ['rock-ingles', '80s-90s'] },
  { term: '1979 The Smashing Pumpkins', year: 1995, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Bullet With Butterfly Wings The Smashing Pumpkins', year: 1995, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Killing in the Name Rage Against the Machine', year: 1992, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Man in the Box Alice in Chains', year: 1990, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Plush Stone Temple Pilots', year: 1992, slugs: ['rock-ingles', '80s-90s'] },

  // ==========================================
  // 70s & 80s CLASSIC ENGLISH ROCK
  // ==========================================
  { term: 'Don\'t Stop Me Now Queen', year: 1978, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'We Will Rock You Queen', year: 1977, slugs: ['rock-ingles'] },
  { term: 'Another One Bites the Dust Queen', year: 1980, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Radio Ga Ga Queen', year: 1984, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'I Want to Break Free Queen', year: 1984, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Back in Black AC/DC', year: 1980, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Thunderstruck AC/DC', year: 1990, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'You Shook Me All Night Long AC/DC', year: 1980, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'It\'s My Life Bon Jovi', year: 2000, slugs: ['rock-ingles'] },
  { term: 'You Give Love a Bad Name Bon Jovi', year: 1986, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Always Bon Jovi', year: 1994, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Pour Some Sugar on Me Def Leppard', year: 1987, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Jump Van Halen', year: 1983, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'With or Without You U2', year: 1987, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Sunday Bloody Sunday U2', year: 1983, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Beautiful Day U2', year: 2000, slugs: ['rock-ingles'] },
  { term: 'Roxanne The Police', year: 1978, slugs: ['rock-ingles'] },
  { term: 'Message in a Bottle The Police', year: 1979, slugs: ['rock-ingles'] },
  { term: 'Sultans of Swing Dire Straits', year: 1978, slugs: ['rock-ingles'] },
  { term: 'Money for Nothing Dire Straits', year: 1985, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Everybody Wants to Rule the World Tears for Fears', year: 1985, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Shout Tears for Fears', year: 1984, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Enjoy the Silence Depeche Mode', year: 1990, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Personal Jesus Depeche Mode', year: 1989, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Friday I\'m in Love The Cure', year: 1992, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'Just Like Heaven The Cure', year: 1987, slugs: ['rock-ingles', '80s-90s', 'indie-rock'] },
  { term: 'In the Air Tonight Phil Collins', year: 1981, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Summer of 69 Bryan Adams', year: 1984, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Eye of the Tiger Survivor', year: 1982, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Africa Toto', year: 1982, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'Hold the Line Toto', year: 1978, slugs: ['rock-ingles'] },
  { term: 'Dreams Fleetwood Mac', year: 1977, slugs: ['rock-ingles'] },
  { term: 'Stairway to Heaven Led Zeppelin', year: 1971, slugs: ['rock-ingles'] },
  { term: 'Another Brick in the Wall Pink Floyd', year: 1979, slugs: ['rock-ingles'] },
  { term: 'Sweet Home Alabama Lynyrd Skynyrd', year: 1974, slugs: ['rock-ingles'] },
  { term: 'Wind of Change Scorpions', year: 1990, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Rock You Like a Hurricane Scorpions', year: 1984, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'I Was Made for Lovin\' You Kiss', year: 1979, slugs: ['rock-ingles'] },
  { term: 'The Final Countdown Europe', year: 1986, slugs: ['rock-ingles', '80s-90s'] },
  { term: 'Listen to Your Heart Roxette', year: 1988, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },
  { term: 'It Must Have Been Love Roxette', year: 1990, slugs: ['rock-ingles', 'pop-internacional', '80s-90s'] },

  // ==========================================
  // 2000s ENGLISH ROCK & POP-ROCK
  // ==========================================
  { term: 'In the End Linkin Park', year: 2000, slugs: ['rock-ingles'] },
  { term: 'Numb Linkin Park', year: 2003, slugs: ['rock-ingles'] },
  { term: 'Bring Me to Life Evanescence', year: 2003, slugs: ['rock-ingles'] },
  { term: 'Yellow Coldplay', year: 2000, slugs: ['rock-ingles', 'indie-rock'] },
  { term: 'Clocks Coldplay', year: 2002, slugs: ['rock-ingles', 'indie-rock'] },
  { term: 'Viva la Vida Coldplay', year: 2008, slugs: ['rock-ingles', 'pop-internacional'] },
  { term: 'This Love Maroon 5', year: 2004, slugs: ['pop-internacional', 'rock-ingles'] },
  { term: 'Complicated Avril Lavigne', year: 2002, slugs: ['pop-internacional', 'rock-ingles'] },
  { term: 'Sk8er Boi Avril Lavigne', year: 2002, slugs: ['pop-internacional', 'rock-ingles'] },
  { term: 'Mr. Brightside The Killers', year: 2003, slugs: ['rock-ingles', 'indie-rock'] },
  { term: 'Somebody Told Me The Killers', year: 2004, slugs: ['rock-ingles', 'indie-rock'] },
  { term: 'Chop Suey System of a Down', year: 2001, slugs: ['rock-ingles'] },
  { term: 'How You Remind Me Nickelback', year: 2001, slugs: ['rock-ingles'] },
  { term: 'The Reason Hoobastank', year: 2003, slugs: ['rock-ingles'] },
  { term: 'Kryptonite 3 Doors Down', year: 2000, slugs: ['rock-ingles'] },
  { term: 'Like a Stone Audioslave', year: 2002, slugs: ['rock-ingles'] },
  { term: 'Welcome to the Black Parade My Chemical Romance', year: 2006, slugs: ['rock-ingles'] },
  { term: 'Misery Business Paramore', year: 2007, slugs: ['rock-ingles'] },
  { term: 'Seven Nation Army The White Stripes', year: 2003, slugs: ['rock-ingles', 'indie-rock'] },
  { term: 'Supermassive Black Hole Muse', year: 2006, slugs: ['rock-ingles', 'indie-rock'] },
];

async function dumpSchema() {
  console.log('📦 Exporting updated schema.sql...');
  let sql = 'SET FOREIGN_KEY_CHECKS = 0;\n\n';
  const tables = ['genres', 'songs', 'song_genres', 'rooms', 'room_players', 'room_played_songs'];

  for (const table of tables) {
    const [createTable]: any = await pool.query('SHOW CREATE TABLE `' + table + '`');
    sql += 'DROP TABLE IF EXISTS `' + table + '`;\n';
    sql += createTable[0]['Create Table'] + ';\n\n';

    const [rows]: any = await pool.query('SELECT * FROM `' + table + '`');
    if (rows.length > 0) {
      for (const row of rows) {
        const cols = Object.keys(row).map((k) => '`' + k + '`').join(', ');
        const vals = Object.values(row)
          .map((v: any) => {
            if (v === null) return 'NULL';
            if (typeof v === 'number') return v;
            if (typeof v === 'boolean') return v ? 1 : 0;
            if (v instanceof Date) return pool.escape(v.toISOString().slice(0, 19).replace('T', ' '));
            if (typeof v === 'object') return pool.escape(JSON.stringify(v));
            return pool.escape(v);
          })
          .join(', ');
        sql += 'INSERT INTO `' + table + '` (' + cols + ') VALUES (' + vals + ');\n';
      }
      sql += '\n';
    }
  }

  sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';
  const outPath = path.resolve(process.cwd(), 'schema.sql');
  fs.writeFileSync(outPath, sql, 'utf8');
  console.log('✅ Updated schema.sql written to:', outPath);
}

async function run() {
  console.log(`🚀 Starting English Classics Seeding (${ENGLISH_CLASSICS.length} songs)...`);

  // Ensure "Rock en Inglés" genre exists!
  await pool.query(
    `INSERT IGNORE INTO genres (name, slug, icon, is_active) VALUES ('Rock en Inglés', 'rock-ingles', '🤘', 1)`
  );

  const [genreRows]: any = await pool.query('SELECT id, slug FROM genres');
  const genreMap = new Map<string, number>();
  for (const g of genreRows) {
    genreMap.set(g.slug, g.id);
  }
  const allGenreId = genreMap.get('all') || 1;

  let added = 0;
  let skipped = 0;

  for (let i = 0; i < ENGLISH_CLASSICS.length; i++) {
    const item = ENGLISH_CLASSICS[i];
    try {
      await new Promise((r) => setTimeout(r, 70));

      let trackTitle = '';
      let trackArtist = '';
      let trackPreview = '';
      let trackCover: string | null = null;
      let externalId = '';
      let provider = 'deezer';

      // 1. Try Deezer Search first (fast, no rate limits, 1000x1000 album covers)
      try {
        const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(item.term)}&limit=1`;
        const dRes = await fetch(deezerUrl, { headers: { Accept: 'application/json' } });
        if (dRes.ok) {
          const dJson: any = await dRes.json();
          if (dJson.data && dJson.data.length > 0 && dJson.data[0].preview) {
            const m = dJson.data[0];
            trackTitle = m.title;
            trackArtist = m.artist?.name || '';
            trackPreview = m.preview;
            trackCover = m.album?.cover_xl || m.album?.cover_big || m.album?.cover_medium || null;
            externalId = `dz_${m.id}`;
            provider = 'deezer';
          }
        }
      } catch {
        // Fallback to iTunes
      }

      // 2. Fallback to iTunes if Deezer didn't return a preview
      if (!trackPreview) {
        try {
          const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(item.term)}&entity=song&limit=1`;
          const iRes = await fetch(itunesUrl);
          if (iRes.ok) {
            const iJson: any = await iRes.json();
            if (iJson.results && iJson.results.length > 0 && iJson.results[0].previewUrl) {
              const m = iJson.results[0];
              trackTitle = m.trackName;
              trackArtist = m.artistName;
              trackPreview = m.previewUrl;
              trackCover = m.artworkUrl100 ? m.artworkUrl100.replace('100x100bb', '600x600bb') : null;
              externalId = `it_${m.trackId}`;
              provider = 'itunes';
            }
          }
        } catch {}
      }

      if (!trackPreview) {
        console.warn(`[${i + 1}/${ENGLISH_CLASSICS.length}] ⚠️ No preview found for: ${item.term}`);
        skipped++;
        continue;
      }

      const releaseYear = item.year;

      const [insertRes]: any = await pool.query(
        `INSERT INTO songs (title, artist, release_year, api_provider, external_track_id, preview_url, cover_url, difficulty)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            artist = VALUES(artist),
            release_year = VALUES(release_year),
            preview_url = VALUES(preview_url),
            cover_url = VALUES(cover_url)`,
        [trackTitle, trackArtist, releaseYear, provider, externalId, trackPreview, trackCover]
      );

      const songId =
        insertRes.insertId ||
        ((await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [externalId]) as any)[0][0]?.id);

      if (songId) {
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allGenreId]);

        for (const slug of item.slugs) {
          const gId = genreMap.get(slug);
          if (gId) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gId]);
          }
        }
        added++;
        console.log(`[${i + 1}/${ENGLISH_CLASSICS.length}] ✓ [${releaseYear}] ${trackTitle} - ${trackArtist} (${provider})`);
      }
    } catch (err: any) {
      console.error(`Error on ${item.term}:`, err.message);
      skipped++;
    }
  }

  const [totalRows]: any = await pool.query(
    "SELECT COUNT(*) as count FROM songs WHERE preview_url IS NOT NULL AND preview_url != ''"
  );
  console.log(`\n🎉 English Classics seeding complete! Added/Updated: ${added}, Skipped: ${skipped}`);
  console.log(`Total playable songs now in EraSpin: ${totalRows[0].count}`);

  await dumpSchema();
  await pool.end();
}

run().catch((err) => {
  console.error('Fatal seeding error:', err);
  process.exit(1);
});
