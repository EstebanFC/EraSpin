import { pool } from '../config/db.js';
import fs from 'fs';
import path from 'path';

interface SongCandidate {
  term: string;
  year: number;
  slugs: string[];
}

const HUGE_CATALOG: SongCandidate[] = [
  // ==========================================
  // REGGAETÓN CLÁSICO Y MODERNO
  // ==========================================
  { term: 'Pobre Diabla Don Omar', year: 2003, slugs: ['reggaeton-clasico'] },
  { term: 'Ella y Yo Don Omar Aventura', year: 2005, slugs: ['reggaeton-clasico', 'salsa-tropical'] },
  { term: 'Bandoleros Don Omar Tego Calderon', year: 2005, slugs: ['reggaeton-clasico'] },
  { term: 'Salio El Sol Don Omar', year: 2006, slugs: ['reggaeton-clasico'] },
  { term: 'Virtual Diva Don Omar', year: 2009, slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Rompe Daddy Yankee', year: 2005, slugs: ['reggaeton-clasico'] },
  { term: 'Ella Me Levanto Daddy Yankee', year: 2007, slugs: ['reggaeton-clasico'] },
  { term: 'Llamado de Emergencia Daddy Yankee', year: 2008, slugs: ['reggaeton-clasico'] },
  { term: 'Pose Daddy Yankee', year: 2008, slugs: ['reggaeton-clasico'] },
  { term: 'Con Calma Daddy Yankee Snow', year: 2019, slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Noche de Sexo Wisin y Yandel Aventura', year: 2006, slugs: ['reggaeton-clasico'] },
  { term: 'Sexy Movimiento Wisin y Yandel', year: 2007, slugs: ['reggaeton-clasico'] },
  { term: 'Abusadora Wisin y Yandel', year: 2009, slugs: ['reggaeton-clasico'] },
  { term: 'Me Estas Tentando Wisin y Yandel', year: 2008, slugs: ['reggaeton-clasico'] },
  { term: 'Algo Me Gusta De Ti Wisin y Yandel Chris Brown', year: 2012, slugs: ['reggaeton-clasico', 'pop-internacional'] },
  { term: 'Callaita Bad Bunny', year: 2019, slugs: ['reggaeton-clasico'] },
  { term: 'Safaera Bad Bunny', year: 2020, slugs: ['reggaeton-clasico'] },
  { term: 'Yo Perreo Sola Bad Bunny', year: 2020, slugs: ['reggaeton-clasico'] },
  { term: 'Me Porto Bonito Bad Bunny Chencho Corleone', year: 2022, slugs: ['reggaeton-clasico'] },
  { term: 'Monaco Bad Bunny', year: 2023, slugs: ['reggaeton-clasico'] },
  { term: '6 AM J Balvin Farruko', year: 2013, slugs: ['reggaeton-clasico'] },
  { term: 'Ay Vamos J Balvin', year: 2014, slugs: ['reggaeton-clasico'] },
  { term: 'Ginza J Balvin', year: 2015, slugs: ['reggaeton-clasico'] },
  { term: 'Rojo J Balvin', year: 2020, slugs: ['reggaeton-clasico'] },
  { term: 'Felices los 4 Maluma', year: 2017, slugs: ['reggaeton-clasico', 'pop-latino'] },
  { term: 'Hawai Maluma', year: 2020, slugs: ['reggaeton-clasico', 'pop-latino'] },
  { term: 'Borro Cassette Maluma', year: 2015, slugs: ['reggaeton-clasico'] },
  { term: 'Dile Que Tu Me Quieres Ozuna', year: 2016, slugs: ['reggaeton-clasico'] },
  { term: 'Se Preparo Ozuna', year: 2017, slugs: ['reggaeton-clasico'] },
  { term: 'Caramelo Ozuna', year: 2020, slugs: ['reggaeton-clasico'] },
  { term: 'Pepas Farruko', year: 2021, slugs: ['reggaeton-clasico', 'electronica-edm'] },
  { term: 'Feliz Cumpleanos Ferxxo Feid', year: 2022, slugs: ['reggaeton-clasico'] },
  { term: 'Normal Feid', year: 2022, slugs: ['reggaeton-clasico'] },
  { term: 'Yandel 150 Yandel Feid', year: 2022, slugs: ['reggaeton-clasico'] },
  { term: 'Travesuras Nicky Jam', year: 2014, slugs: ['reggaeton-clasico'] },
  { term: 'El Perdon Nicky Jam Enrique Iglesias', year: 2015, slugs: ['reggaeton-clasico', 'pop-latino'] },
  { term: 'Hasta el Amanecer Nicky Jam', year: 2016, slugs: ['reggaeton-clasico'] },
  { term: 'X Nicky Jam J Balvin', year: 2018, slugs: ['reggaeton-clasico', 'pop-internacional'] },

  // ==========================================
  // ROCK EN ESPAÑOL Y LATINO
  // ==========================================
  { term: 'Cuando Pase el Temblor Soda Stereo', year: 1985, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'En la Ciudad de la Furia Soda Stereo', year: 1988, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Tratame Suavemente Soda Stereo', year: 1984, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Crimen Gustavo Cerati', year: 2006, slugs: ['rock-espanol'] },
  { term: 'Puente Gustavo Cerati', year: 1999, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Vasos Vacios Los Fabulosos Cadillacs Celia Cruz', year: 1988, slugs: ['rock-espanol', 'salsa-tropical', '80s-90s'] },
  { term: 'Siguiendo la Luna Los Fabulosos Cadillacs', year: 1992, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Mal Bicho Los Fabulosos Cadillacs', year: 1995, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Amores Lejanos Enanitos Verdes', year: 2002, slugs: ['rock-espanol'] },
  { term: 'Luz de Dia Enanitos Verdes', year: 1999, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Por el Resto Enanitos Verdes', year: 1987, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Oye Mi Amor Mana', year: 1992, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Labios Compartidos Mana', year: 2006, slugs: ['rock-espanol'] },
  { term: 'Mariposa Traicionera Mana', year: 2002, slugs: ['rock-espanol'] },
  { term: 'En el Muelle de San Blas Mana', year: 1997, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Celula Que Explota Caifanes', year: 1990, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Viento Caifanes', year: 1988, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'No Dejes Que Caifanes', year: 1992, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Los Dioses Ocultos Caifanes', year: 1990, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'El Baile y el Salon Cafe Tacvba', year: 1994, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Las Flores Cafe Tacvba', year: 1994, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Chilanga Banda Cafe Tacvba', year: 1996, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Maldito Duende Heroes del Silencio', year: 1990, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Chispa Adecuada Heroes del Silencio', year: 1995, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Sirena Varada Heroes del Silencio', year: 1993, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Marta Tiene un Marcapasos Hombres G', year: 1986, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Venezia Hombres G', year: 1985, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'El Ataque de las Chicas Cocodrilo Hombres G', year: 1986, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Voy a Pasarmelo Bien Hombres G', year: 1989, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Sone Zoe', year: 2003, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Labios Rotos Zoe', year: 2011, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Love Zoe', year: 2003, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Arrullo de Estrellas Zoe', year: 2013, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Amateur Molotov', year: 2004, slugs: ['rock-espanol'] },
  { term: 'Marciano Molotov', year: 2004, slugs: ['rock-espanol'] },
  { term: 'Voto Latino Molotov', year: 1997, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'El Amor Despues del Amor Fito Paez', year: 1992, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Mariposa Tecknicolor Fito Paez', year: 1994, slugs: ['rock-espanol', '80s-90s'] },
  { term: '11 y 6 Fito Paez', year: 1985, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Nos Siguen Pegando Abajo Charly Garcia', year: 1983, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'Demoliendo Hoteles Charly Garcia', year: 1984, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Dosis Perfecta Panteon Rococo', year: 1999, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Carencia Panteon Rococo', year: 2002, slugs: ['rock-espanol'] },
  { term: 'Irresponsables Babasonicos', year: 2003, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Putita Babasonicos', year: 2003, slugs: ['rock-espanol', 'indie-rock'] },
  { term: 'Loco Tu Forma de Ser Los Autenticos Decadentes', year: 1989, slugs: ['rock-espanol', '80s-90s'] },
  { term: 'La Guitarra Los Autenticos Decadentes', year: 1995, slugs: ['rock-espanol', '80s-90s'] },

  // ==========================================
  // REGIONAL MEXICANO, CUMBIA Y RANCHERA
  // ==========================================
  { term: 'De Los Besos Que Te Di Christian Nodal', year: 2019, slugs: ['regional-cumbia'] },
  { term: 'Ya No Somos Ni Seremos Christian Nodal', year: 2022, slugs: ['regional-cumbia'] },
  { term: 'No Te Contaron Mal Christian Nodal', year: 2018, slugs: ['regional-cumbia'] },
  { term: 'Ya Superame Grupo Firme', year: 2021, slugs: ['regional-cumbia'] },
  { term: 'El Toxico Grupo Firme Carin Leon', year: 2020, slugs: ['regional-cumbia'] },
  { term: 'Primera Cita Carin Leon', year: 2023, slugs: ['regional-cumbia'] },
  { term: 'La Boda del Huitlacoche Carin Leon', year: 2022, slugs: ['regional-cumbia'] },
  { term: 'Tu Carin Leon', year: 2020, slugs: ['regional-cumbia'] },
  { term: 'El Color de Tus Ojos Banda MS', year: 2017, slugs: ['regional-cumbia'] },
  { term: 'Me Vas a Extranar Banda MS', year: 2016, slugs: ['regional-cumbia'] },
  { term: 'No Me Pidas Perdon Banda MS', year: 2014, slugs: ['regional-cumbia'] },
  { term: 'La Puerta Negra Los Tigres del Norte', year: 1986, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Golpes en el Corazon Los Tigres del Norte', year: 1995, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Jefe de Jefes Los Tigres del Norte', year: 1997, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Como Te Voy a Olvidar Los Angeles Azules', year: 1996, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Mis Sentimientos Los Angeles Azules Ximena Sarinana', year: 2014, slugs: ['regional-cumbia'] },
  { term: 'Amor a Primera Vista Los Angeles Azules Belinda', year: 2019, slugs: ['regional-cumbia', 'pop-latino'] },
  { term: 'Fuerte No Soy Intocable', year: 1999, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Y Todo Para Que Intocable', year: 1997, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Suena Intocable', year: 2002, slugs: ['regional-cumbia'] },
  { term: 'Aire Intocable', year: 2005, slugs: ['regional-cumbia'] },
  { term: 'El Tucanazo Los Tucanes de Tijuana', year: 1996, slugs: ['regional-cumbia', '80s-90s'] },
  { term: 'Lady Gaga Peso Pluma Gabito Ballesteros', year: 2023, slugs: ['regional-cumbia'] },
  { term: 'PRC Peso Pluma Natanael Cano', year: 2023, slugs: ['regional-cumbia'] },
  { term: 'AMG Natanael Cano Peso Pluma Gabito Ballesteros', year: 2022, slugs: ['regional-cumbia'] },
  { term: 'Bebe Dame Fuerza Regida Grupo Frontera', year: 2022, slugs: ['regional-cumbia'] },
  { term: 'Hasta Que Te Conoci Juan Gabriel', year: 1986, slugs: ['pop-latino', 'regional-cumbia', '80s-90s'] },
  { term: 'Querida Juan Gabriel', year: 1984, slugs: ['pop-latino', 'regional-cumbia', '80s-90s'] },
  { term: 'Asi Fue Juan Gabriel', year: 1988, slugs: ['pop-latino', 'regional-cumbia', '80s-90s'] },
  { term: 'El Noa Noa Juan Gabriel', year: 1980, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Abrazame Muy Fuerte Juan Gabriel', year: 2000, slugs: ['pop-latino'] },

  // ==========================================
  // POP Y BALADAS LATINAS
  // ==========================================
  { term: 'Culpable O No Luis Miguel', year: 1988, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Hasta Que Me Olvides Luis Miguel', year: 1993, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Entregate Luis Miguel', year: 1990, slugs: ['pop-latino', '80s-90s'] },
  { term: 'La Media Vuelta Luis Miguel', year: 1994, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Tengo Todo Excepto a Ti Luis Miguel', year: 1990, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Antologia Shakira', year: 1995, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Inevitable Shakira', year: 1998, slugs: ['pop-latino', 'rock-espanol', '80s-90s'] },
  { term: 'Ciega Sordomuda Shakira', year: 1998, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Ojos Asi Shakira', year: 1998, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Whenever Wherever Shakira', year: 2001, slugs: ['pop-latino', 'pop-internacional'] },
  { term: 'La Tortura Shakira Alejandro Sanz', year: 2005, slugs: ['pop-latino', 'reggaeton-clasico'] },
  { term: 'Shakira BZRP Music Sessions Vol 53 Bizarrap', year: 2023, slugs: ['pop-latino', 'pop-internacional'] },
  { term: 'Un Siglo Sin Ti Chayanne', year: 2003, slugs: ['pop-latino'] },
  { term: 'Y Tu Te Vas Chayanne', year: 2002, slugs: ['pop-latino'] },
  { term: 'Provocame Chayanne', year: 1992, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Fiesta en America Chayanne', year: 1987, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Noviembre Sin Ti Reik', year: 2005, slugs: ['pop-latino'] },
  { term: 'Yo Quisiera Reik', year: 2005, slugs: ['pop-latino'] },
  { term: 'Ya Me Entere Reik', year: 2016, slugs: ['pop-latino'] },
  { term: 'Me Niego Reik Ozuna Wisin', year: 2018, slugs: ['pop-latino', 'reggaeton-clasico'] },
  { term: 'Entra en Mi Vida Sin Bandera', year: 2002, slugs: ['pop-latino'] },
  { term: 'Sirena Sin Bandera', year: 2002, slugs: ['pop-latino'] },
  { term: 'Kilometros Sin Bandera', year: 2002, slugs: ['pop-latino'] },
  { term: 'Mientes Tan Bien Sin Bandera', year: 2003, slugs: ['pop-latino'] },
  { term: 'Mientes Camila', year: 2010, slugs: ['pop-latino'] },
  { term: 'Todo Cambio Camila', year: 2006, slugs: ['pop-latino'] },
  { term: 'Alejate de Mi Camila', year: 2010, slugs: ['pop-latino'] },
  { term: 'Lo Aprendi de Ti Ha-Ash', year: 2014, slugs: ['pop-latino'] },
  { term: 'Perdon Perdon Ha-Ash', year: 2014, slugs: ['pop-latino'] },
  { term: 'Estes Donde Estes Ha-Ash', year: 2003, slugs: ['pop-latino'] },
  { term: 'Besos en Guerra Morat Juanes', year: 2017, slugs: ['pop-latino'] },
  { term: 'Cuando Nadie Ve Morat', year: 2018, slugs: ['pop-latino'] },
  { term: 'No Se Va Morat', year: 2018, slugs: ['pop-latino'] },
  { term: 'Corre Jesse y Joy', year: 2011, slugs: ['pop-latino'] },
  { term: 'Espacio Sideral Jesse y Joy', year: 2006, slugs: ['pop-latino'] },
  { term: 'Senora de las Cuatro Decadas Ricardo Arjona', year: 1994, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Historia de Taxi Ricardo Arjona', year: 1994, slugs: ['pop-latino', '80s-90s'] },
  { term: 'Fuiste Tu Ricardo Arjona Gaby Moreno', year: 2011, slugs: ['pop-latino'] },

  // ==========================================
  // SALSA, MERENGUE Y TROPICAL
  // ==========================================
  { term: 'Flor Palida Marc Anthony', year: 2013, slugs: ['salsa-tropical'] },
  { term: 'Ahora Quien Marc Anthony', year: 2004, slugs: ['salsa-tropical', 'pop-latino'] },
  { term: 'Y Hubo Alguien Marc Anthony', year: 1997, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Vivir Lo Nuestro Marc Anthony La India', year: 1994, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Ojala Que Llueva Cafe Juan Luis Guerra', year: 1989, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'El Niagara en Bicicleta Juan Luis Guerra', year: 1998, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Bachata Rosa Juan Luis Guerra', year: 1990, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Las Avispas Juan Luis Guerra', year: 2004, slugs: ['salsa-tropical'] },
  { term: 'Desnudate Mujer Frankie Ruiz', year: 1987, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Tu Con El Frankie Ruiz', year: 1985, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'La Cura Frankie Ruiz', year: 1987, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Que Manera de Quererte Gilberto Santa Rosa', year: 1994, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Conciencia Gilberto Santa Rosa', year: 1991, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Perdoname Gilberto Santa Rosa', year: 1990, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Suavemente Elvis Crespo', year: 1998, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Tu Sonrisa Elvis Crespo', year: 1998, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Pintame Elvis Crespo', year: 1999, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Obsesion Aventura', year: 2002, slugs: ['salsa-tropical', 'pop-latino'] },
  { term: 'Dile al Amor Aventura', year: 2009, slugs: ['salsa-tropical'] },
  { term: 'Propuesta Indecente Romeo Santos', year: 2013, slugs: ['salsa-tropical', 'pop-latino'] },
  { term: 'Eres Mia Romeo Santos', year: 2014, slugs: ['salsa-tropical'] },
  { term: 'Amores Como el Nuestro Jerry Rivera', year: 1992, slugs: ['salsa-tropical', '80s-90s'] },
  { term: 'Mil Horas Sonora Dinamita', year: 1986, slugs: ['salsa-tropical', 'regional-cumbia', '80s-90s'] },
  { term: 'Escandalo Sonora Dinamita', year: 1992, slugs: ['salsa-tropical', 'regional-cumbia', '80s-90s'] },

  // ==========================================
  // INDIE, ROCK ALTERNATIVO Y BRITPOP
  // ==========================================
  { term: 'Last Nite The Strokes', year: 2001, slugs: ['indie-rock'] },
  { term: 'Someday The Strokes', year: 2001, slugs: ['indie-rock'] },
  { term: 'You Only Live Once The Strokes', year: 2006, slugs: ['indie-rock'] },
  { term: 'Do I Wanna Know Arctic Monkeys', year: 2013, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'I Bet You Look Good on the Dancefloor Arctic Monkeys', year: 2005, slugs: ['indie-rock'] },
  { term: '505 Arctic Monkeys', year: 2007, slugs: ['indie-rock'] },
  { term: 'Fluorescent Adolescent Arctic Monkeys', year: 2007, slugs: ['indie-rock'] },
  { term: 'Take Me Out Franz Ferdinand', year: 2004, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Uprising Muse', year: 2009, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Starlight Muse', year: 2006, slugs: ['indie-rock'] },
  { term: 'Supermassive Black Hole Muse', year: 2006, slugs: ['indie-rock'] },
  { term: 'Somebody Told Me The Killers', year: 2004, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'When You Were Young The Killers', year: 2006, slugs: ['indie-rock'] },
  { term: 'Human The Killers', year: 2008, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Feel Good Inc Gorillaz', year: 2005, slugs: ['indie-rock', 'hiphop-rnb', 'pop-internacional'] },
  { term: 'Clint Eastwood Gorillaz', year: 2001, slugs: ['indie-rock', 'hiphop-rnb'] },
  { term: 'On Melancholy Hill Gorillaz', year: 2010, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Pumped Up Kicks Foster The People', year: 2010, slugs: ['indie-rock', 'pop-internacional'] },
  { term: '1901 Phoenix', year: 2009, slugs: ['indie-rock'] },
  { term: 'Kids MGMT', year: 2007, slugs: ['indie-rock', 'electronica-edm'] },
  { term: 'Electric Feel MGMT', year: 2007, slugs: ['indie-rock'] },
  { term: 'Creep Radiohead', year: 1992, slugs: ['indie-rock', '80s-90s'] },
  { term: 'Karma Police Radiohead', year: 1997, slugs: ['indie-rock', '80s-90s'] },
  { term: 'No Surprises Radiohead', year: 1997, slugs: ['indie-rock', '80s-90s'] },
  { term: 'Song 2 Blur', year: 1997, slugs: ['indie-rock', '80s-90s'] },
  { term: 'Somewhere Only We Know Keane', year: 2004, slugs: ['indie-rock', 'pop-internacional'] },
  { term: 'Everybodys Changing Keane', year: 2004, slugs: ['indie-rock'] },
  { term: 'Dulce Soledad Enjambre', year: 2010, slugs: ['indie-rock', 'rock-espanol'] },
  { term: 'Visita Enjambre', year: 2010, slugs: ['indie-rock', 'rock-espanol'] },
  { term: 'La Magia Little Jesus', year: 2016, slugs: ['indie-rock'] },

  // ==========================================
  // ELECTRÓNICA, EDM Y DANCE
  // ==========================================
  { term: 'The Nights Avicii', year: 2014, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Hey Brother Avicii', year: 2013, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Waiting For Love Avicii', year: 2015, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'This Is What You Came For Calvin Harris Rihanna', year: 2016, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'One Kiss Calvin Harris Dua Lipa', year: 2018, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'We Found Love Rihanna Calvin Harris', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'How Deep Is Your Love Calvin Harris Disciples', year: 2015, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Memories David Guetta Kid Cudi', year: 2009, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Without You David Guetta Usher', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Play Hard David Guetta Ne-Yo Akon', year: 2012, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Im Good Blue David Guetta Bebe Rexha', year: 2022, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Closer The Chainsmokers Halsey', year: 2016, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Dont Let Me Down The Chainsmokers Daya', year: 2016, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Lean On Major Lazer DJ Snake MO', year: 2015, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Happier Marshmello Bastille', year: 2018, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Silence Marshmello Khalid', year: 2017, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'Save The World Swedish House Mafia', year: 2011, slugs: ['electronica-edm', 'pop-internacional'] },
  { term: 'The Business Tiesto', year: 2020, slugs: ['electronica-edm'] },
  { term: 'Losing It Fisher', year: 2018, slugs: ['electronica-edm'] },
  { term: 'Sugar Robin Schulz Francesco Yates', year: 2015, slugs: ['electronica-edm', 'pop-internacional'] },

  // ==========================================
  // HIP-HOP, R&B Y SOUL
  // ==========================================
  { term: 'Without Me Eminem', year: 2002, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'The Real Slim Shady Eminem', year: 2000, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Till I Collapse Eminem Nate Dogg', year: 2002, slugs: ['hiphop-rnb'] },
  { term: 'Love The Way You Lie Eminem Rihanna', year: 2010, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Stronger Kanye West', year: 2007, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Gold Digger Kanye West Jamie Foxx', year: 2005, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Heartless Kanye West', year: 2008, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Not Like Us Kendrick Lamar', year: 2024, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'All The Stars Kendrick Lamar SZA', year: 2018, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Swimming Pools Drank Kendrick Lamar', year: 2012, slugs: ['hiphop-rnb'] },
  { term: 'Gods Plan Drake', year: 2018, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'One Dance Drake Kyla Wizkid', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Passionfruit Drake', year: 2017, slugs: ['hiphop-rnb'] },
  { term: 'Hold On Were Going Home Drake', year: 2013, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: '24K Magic Bruno Mars', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Thats What I Like Bruno Mars', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Leave The Door Open Silk Sonic Bruno Mars Anderson Paak', year: 2021, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Treasure Bruno Mars', year: 2012, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Locked Out Of Heaven Bruno Mars', year: 2012, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Starboy The Weeknd Daft Punk', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Cant Feel My Face The Weeknd', year: 2015, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'The Hills The Weeknd', year: 2015, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Save Your Tears The Weeknd', year: 2020, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Die For You The Weeknd', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'SICKO MODE Travis Scott Drake', year: 2018, slugs: ['hiphop-rnb'] },
  { term: 'Goosebumps Travis Scott Kendrick Lamar', year: 2016, slugs: ['hiphop-rnb'] },
  { term: 'Drop It Like Its Hot Snoop Dogg Pharrell', year: 2004, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Sunflower Post Malone Swae Lee', year: 2018, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Circles Post Malone', year: 2019, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Rockstar Post Malone 21 Savage', year: 2017, slugs: ['hiphop-rnb'] },
  { term: 'Congratulations Post Malone Quavo', year: 2016, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'No One Alicia Keys', year: 2007, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'If I Aint Got You Alicia Keys', year: 2003, slugs: ['hiphop-rnb', 'pop-internacional'] },
  { term: 'Fallin Alicia Keys', year: 2001, slugs: ['hiphop-rnb', 'pop-internacional'] },

  // ==========================================
  // CLÁSICOS 80s Y 90s
  // ==========================================
  { term: 'Thriller Michael Jackson', year: 1982, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Beat It Michael Jackson', year: 1982, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Smooth Criminal Michael Jackson', year: 1987, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Bad Michael Jackson', year: 1987, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Dont Stop Til You Get Enough Michael Jackson', year: 1979, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Material Girl Madonna', year: 1984, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Vogue Madonna', year: 1990, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'La Isla Bonita Madonna', year: 1986, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Hung Up Madonna', year: 2005, slugs: ['pop-internacional', 'electronica-edm'] },
  { term: 'I Wanna Dance with Somebody Whitney Houston', year: 1987, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'I Will Always Love You Whitney Houston', year: 1992, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Another One Bites the Dust Queen', year: 1980, slugs: ['80s-90s'] },
  { term: 'Under Pressure Queen David Bowie', year: 1981, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'We Will Rock You Queen', year: 1977, slugs: ['80s-90s'] },
  { term: 'We Are the Champions Queen', year: 1977, slugs: ['80s-90s'] },
  { term: 'Dont Stop Me Now Queen', year: 1978, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Paradise City Guns N Roses', year: 1987, slugs: ['80s-90s'] },
  { term: 'Welcome to the Jungle Guns N Roses', year: 1987, slugs: ['80s-90s'] },
  { term: 'November Rain Guns N Roses', year: 1991, slugs: ['80s-90s'] },
  { term: 'You Give Love a Bad Name Bon Jovi', year: 1986, slugs: ['80s-90s'] },
  { term: 'Its My Life Bon Jovi', year: 2000, slugs: ['pop-internacional'] },
  { term: 'Bed of Roses Bon Jovi', year: 1992, slugs: ['80s-90s'] },
  { term: 'Im Still Standing Elton John', year: 1983, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Rocket Man Elton John', year: 1972, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Dreams Fleetwood Mac', year: 1977, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'In the Air Tonight Phil Collins', year: 1981, slugs: ['80s-90s'] },
  { term: 'Against All Odds Phil Collins', year: 1984, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Careless Whisper George Michael', year: 1984, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Faith George Michael', year: 1987, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Everybody Wants to Rule the World Tears for Fears', year: 1985, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Shout Tears for Fears', year: 1984, slugs: ['80s-90s'] },
  { term: 'Africa Toto', year: 1982, slugs: ['80s-90s', 'pop-internacional'] },
  { term: 'Together Forever Rick Astley', year: 1987, slugs: ['80s-90s', 'pop-internacional'] },

  // ==========================================
  // POP INTERNACIONAL (2000s - 2020s)
  // ==========================================
  { term: 'Blank Space Taylor Swift', year: 2014, slugs: ['pop-internacional'] },
  { term: 'Shake It Off Taylor Swift', year: 2014, slugs: ['pop-internacional'] },
  { term: 'Love Story Taylor Swift', year: 2008, slugs: ['pop-internacional'] },
  { term: 'Cruel Summer Taylor Swift', year: 2019, slugs: ['pop-internacional'] },
  { term: 'Anti-Hero Taylor Swift', year: 2022, slugs: ['pop-internacional'] },
  { term: 'Firework Katy Perry', year: 2010, slugs: ['pop-internacional'] },
  { term: 'Roar Katy Perry', year: 2013, slugs: ['pop-internacional'] },
  { term: 'Hot N Cold Katy Perry', year: 2008, slugs: ['pop-internacional'] },
  { term: 'California Gurls Katy Perry Snoop Dogg', year: 2010, slugs: ['pop-internacional'] },
  { term: 'Dark Horse Katy Perry Juicy J', year: 2013, slugs: ['pop-internacional'] },
  { term: 'Bad Romance Lady Gaga', year: 2009, slugs: ['pop-internacional'] },
  { term: 'Just Dance Lady Gaga Colby O Donis', year: 2008, slugs: ['pop-internacional'] },
  { term: 'Born This Way Lady Gaga', year: 2011, slugs: ['pop-internacional'] },
  { term: 'Shallow Lady Gaga Bradley Cooper', year: 2018, slugs: ['pop-internacional'] },
  { term: 'Dont Stop the Music Rihanna', year: 2007, slugs: ['pop-internacional', 'electronica-edm'] },
  { term: 'Only Girl In the World Rihanna', year: 2010, slugs: ['pop-internacional', 'electronica-edm'] },
  { term: 'Stay Rihanna Mikky Ekko', year: 2012, slugs: ['pop-internacional'] },
  { term: 'Someone Like You Adele', year: 2011, slugs: ['pop-internacional'] },
  { term: 'Hello Adele', year: 2015, slugs: ['pop-internacional'] },
  { term: 'Set Fire to the Rain Adele', year: 2011, slugs: ['pop-internacional'] },
  { term: 'Sugar Maroon 5', year: 2014, slugs: ['pop-internacional'] },
  { term: 'Moves Like Jagger Maroon 5 Christina Aguilera', year: 2011, slugs: ['pop-internacional'] },
  { term: 'She Will Be Loved Maroon 5', year: 2002, slugs: ['pop-internacional'] },
  { term: 'This Love Maroon 5', year: 2002, slugs: ['pop-internacional'] },
  { term: 'Payphone Maroon 5 Wiz Khalifa', year: 2012, slugs: ['pop-internacional'] },
  { term: 'Viva la Vida Coldplay', year: 2008, slugs: ['pop-internacional'] },
  { term: 'The Scientist Coldplay', year: 2002, slugs: ['pop-internacional'] },
  { term: 'Fix You Coldplay', year: 2005, slugs: ['pop-internacional'] },
  { term: 'Clocks Coldplay', year: 2002, slugs: ['pop-internacional'] },
  { term: 'Paradise Coldplay', year: 2011, slugs: ['pop-internacional'] },
  { term: 'Watermelon Sugar Harry Styles', year: 2019, slugs: ['pop-internacional'] },
  { term: 'Sign of the Times Harry Styles', year: 2017, slugs: ['pop-internacional'] },
  { term: 'Drivers License Olivia Rodrigo', year: 2021, slugs: ['pop-internacional'] },
  { term: 'Good 4 U Olivia Rodrigo', year: 2021, slugs: ['pop-internacional', 'indie-rock'] },
  { term: 'Vampire Olivia Rodrigo', year: 2023, slugs: ['pop-internacional'] },
  { term: 'Espresso Sabrina Carpenter', year: 2024, slugs: ['pop-internacional'] },
  { term: 'Please Please Please Sabrina Carpenter', year: 2024, slugs: ['pop-internacional'] },
  { term: 'Dont Start Now Dua Lipa', year: 2019, slugs: ['pop-internacional', 'electronica-edm'] },
  { term: 'New Rules Dua Lipa', year: 2017, slugs: ['pop-internacional'] },
  { term: 'Happier Than Ever Billie Eilish', year: 2021, slugs: ['pop-internacional', 'indie-rock'] },
  { term: 'Birds of a Feather Billie Eilish', year: 2024, slugs: ['pop-internacional'] },
  { term: 'Chandelier Sia', year: 2014, slugs: ['pop-internacional'] },
  { term: 'Cheap Thrills Sia', year: 2016, slugs: ['pop-internacional'] }
];

async function dumpSchema() {
  console.log('\n📦 Exporting database dump to schema.sql...');
  let sql = 'SET FOREIGN_KEY_CHECKS = 0;\n\n';

  const tables = ['genres', 'songs', 'song_genres', 'rooms', 'room_players', 'room_played_songs'];
  const conn = await pool.getConnection();

  try {
    for (const table of tables) {
      const [createTable]: any = await conn.query('SHOW CREATE TABLE `' + table + '`');
      sql += 'DROP TABLE IF EXISTS `' + table + '`;\n';
      sql += createTable[0]['Create Table'] + ';\n\n';

      const [rows]: any = await conn.query('SELECT * FROM `' + table + '`');
      if (rows.length > 0) {
        for (const row of rows) {
          const cols = Object.keys(row).map(k => '`' + k + '`').join(', ');
          const vals = Object.values(row).map((v: any) => {
            if (v === null) return 'NULL';
            if (typeof v === 'number') return v;
            if (typeof v === 'boolean') return v ? 1 : 0;
            if (v instanceof Date) return conn.escape(v.toISOString().slice(0, 19).replace('T', ' '));
            if (typeof v === 'object') return conn.escape(JSON.stringify(v));
            return conn.escape(v);
          }).join(', ');
          sql += 'INSERT INTO `' + table + '` (' + cols + ') VALUES (' + vals + ');\n';
        }
        sql += '\n';
      }
    }

    sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';
    
    // Save to server/schema.sql and root schema.sql if applicable
    const candidates = [
      path.resolve(process.cwd(), 'schema.sql'),
      path.resolve(process.cwd(), 'server', 'schema.sql'),
    ];
    for (const p of candidates) {
      try {
        fs.writeFileSync(p, sql, 'utf8');
        console.log(`✅ schema.sql written to: ${p}`);
      } catch (err) {}
    }
  } finally {
    conn.release();
  }
}

async function fetchWithRetry(url: string, retries = 5): Promise<any> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/json',
        },
      });
      if (res.status === 429 || res.status === 403) {
        const waitMs = attempt * 3000;
        console.warn(`[Rate Limit ${res.status}] Pausing ${waitMs}ms before retry attempt ${attempt}/${retries}...`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err: any) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw new Error('Exceeded max retries');
}

async function run() {
  console.log(`🚀 Starting massive song catalog seeding (${HUGE_CATALOG.length} candidates)...`);

  const [genreRows]: any = await pool.query('SELECT id, slug FROM genres');
  const genreMap = new Map<string, number>();
  for (const g of genreRows) {
    genreMap.set(g.slug, g.id);
  }
  const allGenreId = genreMap.get('all') || 1;

  let added = 0;
  let skipped = 0;

  for (let i = 0; i < HUGE_CATALOG.length; i++) {
    const item = HUGE_CATALOG[i];
    try {
      await new Promise((r) => setTimeout(r, 80));

      let trackTitle = '';
      let trackArtist = '';
      let trackPreview = '';
      let trackCover: string | null = null;
      let externalId = '';
      let provider = 'deezer';

      // 1. Try Deezer Search first (fast, no rate limits, 1000x1000 album covers)
      try {
        const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(item.term)}&limit=1`;
        const dRes = await fetch(deezerUrl, {
          headers: { 'Accept': 'application/json' }
        });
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
      } catch (dErr) {
        // Fallback to iTunes
      }

      // 2. Fallback to iTunes if Deezer didn't have preview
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
        } catch (iErr) {}
      }

      if (!trackPreview) {
        console.warn(`[${i + 1}/${HUGE_CATALOG.length}] ⚠️ No preview found for: ${item.term}`);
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

      const songId = insertRes.insertId || ((await pool.query('SELECT id FROM songs WHERE external_track_id = ?', [externalId]) as any)[0][0]?.id);

      if (songId) {
        await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, allGenreId]);

        for (const slug of item.slugs) {
          const gId = genreMap.get(slug);
          if (gId) {
            await pool.query('INSERT IGNORE INTO song_genres (song_id, genre_id) VALUES (?, ?)', [songId, gId]);
          }
        }
        added++;
        console.log(`[${i + 1}/${HUGE_CATALOG.length}] ✓ [${releaseYear}] ${trackTitle} - ${trackArtist} (${provider})`);
      }
    } catch (err: any) {
      console.error(`Error on ${item.term}:`, err.message);
      skipped++;
    }
  }

  const [totalRows]: any = await pool.query("SELECT COUNT(*) as count FROM songs WHERE preview_url IS NOT NULL AND preview_url != ''");
  console.log(`\n🎉 Seeding complete! Added/Updated: ${added}, Skipped: ${skipped}`);
  console.log(`Total playable songs now in EraSpin: ${totalRows[0].count}`);

  await dumpSchema();
  await pool.end();
}

run().catch((err) => {
  console.error('Fatal seeding error:', err);
  process.exit(1);
});
