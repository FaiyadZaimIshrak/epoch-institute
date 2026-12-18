// Wave ms3 (18 Dec 2026): two states the register lacked, found by the borders on the globe (Cliopatria draws both; with
// no register state its shapes were drawn under their own names, linked to nothing): East Germany, between Allied-occupied
// Germany and the Federal Republic it joined, and the Free City of Danzig of 1920-1939 (the register had only Napoleon's of
// 1807-1814). Format as scripts/states/ms1/register.js.
module.exports = [
  ['german-democratic-republic', 'German Democratic Republic', 'republic', 1949, 1990, 'East Berlin', ['Germany'], ['East Germany', 'GDR', 'DDR'],
    [['successor-of', 'allied-occupied-germany', 1949], ['merged-into', 'federal-republic-of-germany', 1990]], 'federal-republic-of-germany', 'East Germany'],
  ['free-city-of-danzig-1920-1939', 'Free City of Danzig (1920-1939)', 'city-state', 1920, 1939, 'Danzig', ['Poland'], ['Free City of Danzig', 'Freie Stadt Danzig', 'Wolne Miasto Gdańsk'],
    [['successor-of', 'weimar-republic', 1920], ['conquered-by', 'nazi-germany', 1939]], 'free-city-of-danzig-1807-1814', 'Free City of Danzig']
];
