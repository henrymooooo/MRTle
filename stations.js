(function (root) {
  'use strict';

  const LINES = {
    NS: { id: 'NS', name: 'North-South Line', color: '#d42e12', text: '#ffffff' },
    EW: { id: 'EW', name: 'East-West Line', color: '#009645', text: '#ffffff' },
    NE: { id: 'NE', name: 'North East Line', color: '#9900aa', text: '#ffffff' },
    CC: { id: 'CC', name: 'Circle Line', color: '#fa9e0d', text: '#111827' },
    DT: { id: 'DT', name: 'Downtown Line', color: '#005ec4', text: '#ffffff' },
    TE: { id: 'TE', name: 'Thomson-East Coast Line', color: '#9d5b25', text: '#ffffff' }
  };

  // All 149 operational MRT stations as of 1 Jan 2027 (excludes unopened Bukit Brown, Mount Pleasant, Marina South, Founders' Memorial).
  const RAW_STATIONS = [
    // --- North-South Line (NS) ---
    { id: 'jurong-east', name: 'Jurong East', codes: ['NS1', 'EW24'], lat: 1.33315, lng: 103.74228 },
    { id: 'bukit-batok', name: 'Bukit Batok', codes: ['NS2'], lat: 1.34903, lng: 103.74957 },
    { id: 'bukit-gombak', name: 'Bukit Gombak', codes: ['NS3'], lat: 1.35861, lng: 103.75179 },
    { id: 'choa-chu-kang', name: 'Choa Chu Kang', codes: ['NS4'], lat: 1.38536, lng: 103.74437 },
    { id: 'yew-tee', name: 'Yew Tee', codes: ['NS5'], lat: 1.39753, lng: 103.74740 },
    { id: 'kranji', name: 'Kranji', codes: ['NS7'], lat: 1.42508, lng: 103.76214 },
    { id: 'marsiling', name: 'Marsiling', codes: ['NS8'], lat: 1.43252, lng: 103.77407 },
    { id: 'woodlands', name: 'Woodlands', codes: ['NS9', 'TE2'], lat: 1.43682, lng: 103.78607 },
    { id: 'admiralty', name: 'Admiralty', codes: ['NS10'], lat: 1.44059, lng: 103.80099 },
    { id: 'sembawang', name: 'Sembawang', codes: ['NS11'], lat: 1.44905, lng: 103.82005 },
    { id: 'canberra', name: 'Canberra', codes: ['NS12'], lat: 1.44307, lng: 103.82970 },
    { id: 'yishun', name: 'Yishun', codes: ['NS13'], lat: 1.42944, lng: 103.83501 },
    { id: 'khatib', name: 'Khatib', codes: ['NS14'], lat: 1.41738, lng: 103.83298 },
    { id: 'yio-chu-kang', name: 'Yio Chu Kang', codes: ['NS15'], lat: 1.38176, lng: 103.84494 },
    { id: 'ang-mo-kio', name: 'Ang Mo Kio', codes: ['NS16'], lat: 1.36993, lng: 103.84956 },
    { id: 'bishan', name: 'Bishan', codes: ['NS17', 'CC15'], lat: 1.35131, lng: 103.84914 },
    { id: 'braddell', name: 'Braddell', codes: ['NS18'], lat: 1.34047, lng: 103.84679 },
    { id: 'toa-payoh', name: 'Toa Payoh', codes: ['NS19'], lat: 1.33262, lng: 103.84750 },
    { id: 'novena', name: 'Novena', codes: ['NS20'], lat: 1.32044, lng: 103.84383 },
    { id: 'newton', name: 'Newton', codes: ['NS21', 'DT11'], lat: 1.31232, lng: 103.83798 },
    { id: 'orchard', name: 'Orchard', codes: ['NS22', 'TE14'], lat: 1.30398, lng: 103.83186 },
    { id: 'somerset', name: 'Somerset', codes: ['NS23'], lat: 1.30026, lng: 103.83908 },
    { id: 'dhoby-ghaut', name: 'Dhoby Ghaut', codes: ['NS24', 'NE6', 'CC1'], lat: 1.29891, lng: 103.84611 },
    { id: 'city-hall', name: 'City Hall', codes: ['NS25', 'EW13'], lat: 1.29299, lng: 103.85258 },
    { id: 'raffles-place', name: 'Raffles Place', codes: ['NS26', 'EW14'], lat: 1.28393, lng: 103.85146 },
    { id: 'marina-bay', name: 'Marina Bay', codes: ['NS27', 'CC33', 'TE20'], lat: 1.27643, lng: 103.85459 },
    { id: 'marina-south-pier', name: 'Marina South Pier', codes: ['NS28'], lat: 1.27103, lng: 103.86245 },

    // --- East-West Line (EW / CG) ---
    { id: 'pasir-ris', name: 'Pasir Ris', codes: ['EW1'], lat: 1.37303, lng: 103.94928 },
    { id: 'tampines', name: 'Tampines', codes: ['EW2', 'DT32'], lat: 1.35327, lng: 103.94515 },
    { id: 'simei', name: 'Simei', codes: ['EW3'], lat: 1.34320, lng: 103.95337 },
    { id: 'tanah-merah', name: 'Tanah Merah', codes: ['EW4'], lat: 1.32719, lng: 103.94635 },
    { id: 'bedok', name: 'Bedok', codes: ['EW5'], lat: 1.32398, lng: 103.92998 },
    { id: 'kembangan', name: 'Kembangan', codes: ['EW6'], lat: 1.32104, lng: 103.91294 },
    { id: 'eunos', name: 'Eunos', codes: ['EW7'], lat: 1.31978, lng: 103.90325 },
    { id: 'paya-lebar', name: 'Paya Lebar', codes: ['EW8', 'CC9'], lat: 1.31769, lng: 103.89275 },
    { id: 'aljunied', name: 'Aljunied', codes: ['EW9'], lat: 1.31643, lng: 103.88290 },
    { id: 'kallang', name: 'Kallang', codes: ['EW10'], lat: 1.31149, lng: 103.87139 },
    { id: 'lavender', name: 'Lavender', codes: ['EW11'], lat: 1.30738, lng: 103.86277 },
    { id: 'bugis', name: 'Bugis', codes: ['EW12', 'DT14'], lat: 1.30047, lng: 103.85571 },
    { id: 'tanjong-pagar', name: 'Tanjong Pagar', codes: ['EW15'], lat: 1.27656, lng: 103.84573 },
    { id: 'outram-park', name: 'Outram Park', codes: ['EW16', 'NE3', 'TE17'], lat: 1.28022, lng: 103.83948 },
    { id: 'tiong-bahru', name: 'Tiong Bahru', codes: ['EW17'], lat: 1.28610, lng: 103.82702 },
    { id: 'redhill', name: 'Redhill', codes: ['EW18'], lat: 1.28956, lng: 103.81682 },
    { id: 'queenstown', name: 'Queenstown', codes: ['EW19'], lat: 1.29455, lng: 103.80608 },
    { id: 'commonwealth', name: 'Commonwealth', codes: ['EW20'], lat: 1.30244, lng: 103.79831 },
    { id: 'buona-vista', name: 'Buona Vista', codes: ['EW21', 'CC22'], lat: 1.30722, lng: 103.79025 },
    { id: 'dover', name: 'Dover', codes: ['EW22'], lat: 1.31141, lng: 103.77864 },
    { id: 'clementi', name: 'Clementi', codes: ['EW23'], lat: 1.31512, lng: 103.76520 },
    { id: 'chinese-garden', name: 'Chinese Garden', codes: ['EW25'], lat: 1.34235, lng: 103.73260 },
    { id: 'lakeside', name: 'Lakeside', codes: ['EW26'], lat: 1.34426, lng: 103.72095 },
    { id: 'boon-lay', name: 'Boon Lay', codes: ['EW27'], lat: 1.33860, lng: 103.70606 },
    { id: 'pioneer', name: 'Pioneer', codes: ['EW28'], lat: 1.33759, lng: 103.69732 },
    { id: 'joo-koon', name: 'Joo Koon', codes: ['EW29'], lat: 1.32772, lng: 103.67837 },
    { id: 'gul-circle', name: 'Gul Circle', codes: ['EW30'], lat: 1.31947, lng: 103.66053 },
    { id: 'tuas-crescent', name: 'Tuas Crescent', codes: ['EW31'], lat: 1.32103, lng: 103.64908 },
    { id: 'tuas-west-road', name: 'Tuas West Road', codes: ['EW32'], lat: 1.32998, lng: 103.63962 },
    { id: 'tuas-link', name: 'Tuas Link', codes: ['EW33'], lat: 1.34088, lng: 103.63699 },
    { id: 'expo', name: 'Expo', codes: ['CG1', 'DT35'], lat: 1.33455, lng: 103.96154 },
    { id: 'changi-airport', name: 'Changi Airport', codes: ['CG2'], lat: 1.35748, lng: 103.98883 },

    // --- North East Line (NE) ---
    { id: 'harbourfront', name: 'HarbourFront', codes: ['NE1', 'CC29'], lat: 1.26539, lng: 103.82153 },
    { id: 'chinatown', name: 'Chinatown', codes: ['NE4', 'DT19'], lat: 1.28436, lng: 103.84342 },
    { id: 'clarke-quay', name: 'Clarke Quay', codes: ['NE5'], lat: 1.28839, lng: 103.84655 },
    { id: 'little-india', name: 'Little India', codes: ['NE7', 'DT12'], lat: 1.30680, lng: 103.84915 },
    { id: 'farrer-park', name: 'Farrer Park', codes: ['NE8'], lat: 1.31231, lng: 103.85426 },
    { id: 'boon-keng', name: 'Boon Keng', codes: ['NE9'], lat: 1.31933, lng: 103.86157 },
    { id: 'potong-pasir', name: 'Potong Pasir', codes: ['NE10'], lat: 1.33138, lng: 103.86906 },
    { id: 'woodleigh', name: 'Woodleigh', codes: ['NE11'], lat: 1.33919, lng: 103.87082 },
    { id: 'serangoon', name: 'Serangoon', codes: ['NE12', 'CC13'], lat: 1.34971, lng: 103.87357 },
    { id: 'kovan', name: 'Kovan', codes: ['NE13'], lat: 1.36018, lng: 103.88506 },
    { id: 'hougang', name: 'Hougang', codes: ['NE14'], lat: 1.37129, lng: 103.89238 },
    { id: 'buangkok', name: 'Buangkok', codes: ['NE15'], lat: 1.38287, lng: 103.89312 },
    { id: 'sengkang', name: 'Sengkang', codes: ['NE16'], lat: 1.39169, lng: 103.89548 },
    { id: 'punggol', name: 'Punggol', codes: ['NE17'], lat: 1.40455, lng: 103.90207 },
    { id: 'punggol-coast', name: 'Punggol Coast', codes: ['NE18'], lat: 1.41495, lng: 103.91020 },

    // --- Circle Line (CC, incl. CCL6 loop) ---
    { id: 'bras-basah', name: 'Bras Basah', codes: ['CC2'], lat: 1.29686, lng: 103.85067 },
    { id: 'esplanade', name: 'Esplanade', codes: ['CC3'], lat: 1.29366, lng: 103.85508 },
    { id: 'promenade', name: 'Promenade', codes: ['CC4', 'DT15'], lat: 1.29289, lng: 103.86129 },
    { id: 'nicoll-highway', name: 'Nicoll Highway', codes: ['CC5'], lat: 1.29977, lng: 103.86364 },
    { id: 'stadium', name: 'Stadium', codes: ['CC6'], lat: 1.30281, lng: 103.87534 },
    { id: 'mountbatten', name: 'Mountbatten', codes: ['CC7'], lat: 1.30620, lng: 103.88253 },
    { id: 'dakota', name: 'Dakota', codes: ['CC8'], lat: 1.30855, lng: 103.88906 },
    { id: 'macpherson', name: 'MacPherson', codes: ['CC10', 'DT26'], lat: 1.32615, lng: 103.88929 },
    { id: 'tai-seng', name: 'Tai Seng', codes: ['CC11'], lat: 1.33514, lng: 103.88839 },
    { id: 'bartley', name: 'Bartley', codes: ['CC12'], lat: 1.34250, lng: 103.88018 },
    { id: 'lorong-chuan', name: 'Lorong Chuan', codes: ['CC14'], lat: 1.35161, lng: 103.86415 },
    { id: 'marymount', name: 'Marymount', codes: ['CC16'], lat: 1.34871, lng: 103.83942 },
    { id: 'caldecott', name: 'Caldecott', codes: ['CC17', 'TE9'], lat: 1.33767, lng: 103.83953 },
    { id: 'botanic-gardens', name: 'Botanic Gardens', codes: ['CC19', 'DT9'], lat: 1.32212, lng: 103.81499 },
    { id: 'farrer-road', name: 'Farrer Road', codes: ['CC20'], lat: 1.31744, lng: 103.80738 },
    { id: 'holland-village', name: 'Holland Village', codes: ['CC21'], lat: 1.31189, lng: 103.79640 },
    { id: 'one-north', name: 'one-north', codes: ['CC23'], lat: 1.29976, lng: 103.78746 },
    { id: 'kent-ridge', name: 'Kent Ridge', codes: ['CC24'], lat: 1.29353, lng: 103.78457 },
    { id: 'haw-par-villa', name: 'Haw Par Villa', codes: ['CC25'], lat: 1.28257, lng: 103.78175 },
    { id: 'pasir-panjang', name: 'Pasir Panjang', codes: ['CC26'], lat: 1.27621, lng: 103.79135 },
    { id: 'labrador-park', name: 'Labrador Park', codes: ['CC27'], lat: 1.27225, lng: 103.80263 },
    { id: 'telok-blangah', name: 'Telok Blangah', codes: ['CC28'], lat: 1.27071, lng: 103.80976 },
    { id: 'keppel', name: 'Keppel', codes: ['CC30'], lat: 1.26965, lng: 103.83150 },
    { id: 'cantonment', name: 'Cantonment', codes: ['CC31'], lat: 1.27350, lng: 103.83860 },
    { id: 'prince-edward-road', name: 'Prince Edward Road', codes: ['CC32'], lat: 1.27305, lng: 103.84695 },
    { id: 'bayfront', name: 'Bayfront', codes: ['CC34', 'DT16'], lat: 1.28187, lng: 103.85908 },

    // --- Downtown Line (DT, incl. Hume & DTL3e) ---
    { id: 'bukit-panjang', name: 'Bukit Panjang', codes: ['DT1'], lat: 1.37900, lng: 103.76154 },
    { id: 'cashew', name: 'Cashew', codes: ['DT2'], lat: 1.36982, lng: 103.76444 },
    { id: 'hillview', name: 'Hillview', codes: ['DT3'], lat: 1.36234, lng: 103.76742 },
    { id: 'hume', name: 'Hume', codes: ['DT4'], lat: 1.35470, lng: 103.76955 },
    { id: 'beauty-world', name: 'Beauty World', codes: ['DT5'], lat: 1.34122, lng: 103.77579 },
    { id: 'king-albert-park', name: 'King Albert Park', codes: ['DT6'], lat: 1.33566, lng: 103.78340 },
    { id: 'sixth-avenue', name: 'Sixth Avenue', codes: ['DT7'], lat: 1.33086, lng: 103.79691 },
    { id: 'tan-kah-kee', name: 'Tan Kah Kee', codes: ['DT8'], lat: 1.32556, lng: 103.80776 },
    { id: 'stevens', name: 'Stevens', codes: ['DT10', 'TE11'], lat: 1.32007, lng: 103.82602 },
    { id: 'rochor', name: 'Rochor', codes: ['DT13'], lat: 1.30385, lng: 103.85277 },
    { id: 'downtown', name: 'Downtown', codes: ['DT17'], lat: 1.27945, lng: 103.85284 },
    { id: 'telok-ayer', name: 'Telok Ayer', codes: ['DT18'], lat: 1.28207, lng: 103.84865 },
    { id: 'fort-canning', name: 'Fort Canning', codes: ['DT20'], lat: 1.29248, lng: 103.84433 },
    { id: 'bencoolen', name: 'Bencoolen', codes: ['DT21'], lat: 1.29892, lng: 103.85035 },
    { id: 'jalan-besar', name: 'Jalan Besar', codes: ['DT22'], lat: 1.30517, lng: 103.85530 },
    { id: 'bendemeer', name: 'Bendemeer', codes: ['DT23'], lat: 1.31367, lng: 103.86298 },
    { id: 'geylang-bahru', name: 'Geylang Bahru', codes: ['DT24'], lat: 1.32130, lng: 103.87162 },
    { id: 'mattar', name: 'Mattar', codes: ['DT25'], lat: 1.32688, lng: 103.88325 },
    { id: 'ubi', name: 'Ubi', codes: ['DT27'], lat: 1.32997, lng: 103.89923 },
    { id: 'kaki-bukit', name: 'Kaki Bukit', codes: ['DT28'], lat: 1.33497, lng: 103.90846 },
    { id: 'bedok-north', name: 'Bedok North', codes: ['DT29'], lat: 1.33474, lng: 103.91798 },
    { id: 'bedok-reservoir', name: 'Bedok Reservoir', codes: ['DT30'], lat: 1.33661, lng: 103.93223 },
    { id: 'tampines-west', name: 'Tampines West', codes: ['DT31'], lat: 1.34552, lng: 103.93844 },
    { id: 'tampines-east', name: 'Tampines East', codes: ['DT33'], lat: 1.35619, lng: 103.95463 },
    { id: 'upper-changi', name: 'Upper Changi', codes: ['DT34'], lat: 1.34174, lng: 103.96147 },
    { id: 'xilin', name: 'Xilin', codes: ['DT36'], lat: 1.32895, lng: 103.96475 },
    { id: 'sungei-bedok', name: 'Sungei Bedok', codes: ['DT37', 'TE31'], lat: 1.32040, lng: 103.95690 },

    // --- Thomson-East Coast Line (TE, incl. TEL5) ---
    { id: 'woodlands-north', name: 'Woodlands North', codes: ['TE1'], lat: 1.44829, lng: 103.78569 },
    { id: 'woodlands-south', name: 'Woodlands South', codes: ['TE3'], lat: 1.42740, lng: 103.79326 },
    { id: 'springleaf', name: 'Springleaf', codes: ['TE4'], lat: 1.39758, lng: 103.81786 },
    { id: 'lentor', name: 'Lentor', codes: ['TE5'], lat: 1.38551, lng: 103.83574 },
    { id: 'mayflower', name: 'Mayflower', codes: ['TE6'], lat: 1.37146, lng: 103.83657 },
    { id: 'bright-hill', name: 'Bright Hill', codes: ['TE7'], lat: 1.36328, lng: 103.83327 },
    { id: 'upper-thomson', name: 'Upper Thomson', codes: ['TE8'], lat: 1.35442, lng: 103.83290 },
    { id: 'napier', name: 'Napier', codes: ['TE12'], lat: 1.30680, lng: 103.81895 },
    { id: 'orchard-boulevard', name: 'Orchard Boulevard', codes: ['TE13'], lat: 1.30242, lng: 103.82387 },
    { id: 'great-world', name: 'Great World', codes: ['TE15'], lat: 1.29395, lng: 103.83372 },
    { id: 'havelock', name: 'Havelock', codes: ['TE16'], lat: 1.28851, lng: 103.83359 },
    { id: 'maxwell', name: 'Maxwell', codes: ['TE18'], lat: 1.28053, lng: 103.84388 },
    { id: 'shenton-way', name: 'Shenton Way', codes: ['TE19'], lat: 1.27772, lng: 103.85037 },
    { id: 'gardens-by-the-bay', name: 'Gardens by the Bay', codes: ['TE22'], lat: 1.27849, lng: 103.86745 },
    { id: 'tanjong-rhu', name: 'Tanjong Rhu', codes: ['TE23'], lat: 1.29740, lng: 103.87320 },
    { id: 'katong-park', name: 'Katong Park', codes: ['TE24'], lat: 1.29785, lng: 103.88585 },
    { id: 'tanjong-katong', name: 'Tanjong Katong', codes: ['TE25'], lat: 1.29945, lng: 103.89730 },
    { id: 'marine-parade', name: 'Marine Parade', codes: ['TE26'], lat: 1.30260, lng: 103.90495 },
    { id: 'marine-terrace', name: 'Marine Terrace', codes: ['TE27'], lat: 1.30655, lng: 103.91540 },
    { id: 'siglap', name: 'Siglap', codes: ['TE28'], lat: 1.30980, lng: 103.92960 },
    { id: 'bayshore', name: 'Bayshore', codes: ['TE29'], lat: 1.31335, lng: 103.94225 },
    { id: 'bedok-south', name: 'Bedok South', codes: ['TE30'], lat: 1.31685, lng: 103.94985 }
  ];

  // Ordered operational line sequences as of 1 Jan 2027
  const LINE_SEQUENCES = [
    {
      line: 'NS',
      stations: [
        'jurong-east', 'bukit-batok', 'bukit-gombak', 'choa-chu-kang', 'yew-tee',
        'kranji', 'marsiling', 'woodlands', 'admiralty', 'sembawang', 'canberra',
        'yishun', 'khatib', 'yio-chu-kang', 'ang-mo-kio', 'bishan', 'braddell',
        'toa-payoh', 'novena', 'newton', 'orchard', 'somerset', 'dhoby-ghaut',
        'city-hall', 'raffles-place', 'marina-bay', 'marina-south-pier'
      ]
    },
    {
      line: 'EW',
      stations: [
        'pasir-ris', 'tampines', 'simei', 'tanah-merah', 'bedok', 'kembangan',
        'eunos', 'paya-lebar', 'aljunied', 'kallang', 'lavender', 'bugis',
        'city-hall', 'raffles-place', 'tanjong-pagar', 'outram-park', 'tiong-bahru',
        'redhill', 'queenstown', 'commonwealth', 'buona-vista', 'dover', 'clementi',
        'jurong-east', 'chinese-garden', 'lakeside', 'boon-lay', 'pioneer',
        'joo-koon', 'gul-circle', 'tuas-crescent', 'tuas-west-road', 'tuas-link'
      ]
    },
    {
      line: 'EW',
      stations: ['tanah-merah', 'expo', 'changi-airport']
    },
    {
      line: 'NE',
      stations: [
        'harbourfront', 'outram-park', 'chinatown', 'clarke-quay', 'dhoby-ghaut',
        'little-india', 'farrer-park', 'boon-keng', 'potong-pasir', 'woodleigh',
        'serangoon', 'kovan', 'hougang', 'buangkok', 'sengkang', 'punggol',
        'punggol-coast'
      ]
    },
    {
      line: 'CC',
      stations: ['dhoby-ghaut', 'bras-basah', 'esplanade', 'promenade']
    },
    {
      line: 'CC',
      stations: [
        'promenade', 'nicoll-highway', 'stadium', 'mountbatten', 'dakota',
        'paya-lebar', 'macpherson', 'tai-seng', 'bartley', 'serangoon',
        'lorong-chuan', 'bishan', 'marymount', 'caldecott', 'botanic-gardens',
        'farrer-road', 'holland-village', 'buona-vista', 'one-north', 'kent-ridge',
        'haw-par-villa', 'pasir-panjang', 'labrador-park', 'telok-blangah',
        'harbourfront', 'keppel', 'cantonment', 'prince-edward-road',
        'marina-bay', 'bayfront', 'promenade'
      ]
    },
    {
      line: 'DT',
      stations: [
        'bukit-panjang', 'cashew', 'hillview', 'hume', 'beauty-world',
        'king-albert-park', 'sixth-avenue', 'tan-kah-kee', 'botanic-gardens',
        'stevens', 'newton', 'little-india', 'rochor', 'bugis', 'promenade',
        'bayfront', 'downtown', 'telok-ayer', 'chinatown', 'fort-canning',
        'bencoolen', 'jalan-besar', 'bendemeer', 'geylang-bahru', 'mattar',
        'macpherson', 'ubi', 'kaki-bukit', 'bedok-north', 'bedok-reservoir',
        'tampines-west', 'tampines', 'tampines-east', 'upper-changi', 'expo',
        'xilin', 'sungei-bedok'
      ]
    },
    {
      line: 'TE',
      stations: [
        'woodlands-north', 'woodlands', 'woodlands-south', 'springleaf', 'lentor',
        'mayflower', 'bright-hill', 'upper-thomson', 'caldecott', 'stevens',
        'napier', 'orchard-boulevard', 'orchard', 'great-world', 'havelock',
        'outram-park', 'maxwell', 'shenton-way', 'marina-bay', 'gardens-by-the-bay',
        'tanjong-rhu', 'katong-park', 'tanjong-katong', 'marine-parade',
        'marine-terrace', 'siglap', 'bayshore', 'bedok-south', 'sungei-bedok'
      ]
    }
  ];

  // Simplified Singapore mainland + Sentosa coastline (lat, lng)
  const RAW_ISLAND_POLYGONS = [
    [
      [1.338, 103.620], [1.365, 103.635], [1.410, 103.665], [1.435, 103.700],
      [1.450, 103.745], [1.455, 103.788], [1.466, 103.818], [1.448, 103.852],
      [1.425, 103.875], [1.420, 103.908], [1.402, 103.928], [1.388, 103.968],
      [1.390, 104.005], [1.358, 104.018], [1.320, 103.982], [1.308, 103.952],
      [1.298, 103.912], [1.288, 103.880], [1.275, 103.868], [1.265, 103.842],
      [1.262, 103.816], [1.270, 103.790], [1.290, 103.758], [1.305, 103.720],
      [1.298, 103.675], [1.280, 103.642], [1.305, 103.622]
    ],
    // Sentosa
    [
      [1.258, 103.812], [1.260, 103.835], [1.248, 103.842],
      [1.242, 103.822], [1.249, 103.808]
    ]
  ];

  // Project lat/lng into 1000x620 SVG space with radial expansion in downtown CBD
  const CENTER_LAT = 1.292;
  const CENTER_LNG = 103.848;
  const LNG_MIN = 103.615;
  const LNG_MAX = 104.020;
  const LAT_MIN = 1.235;
  const LAT_MAX = 1.472;
  const MAP_W = 1000;
  const MAP_H = 620;
  const PAD_X = 48;
  const PAD_Y = 44;

  function projectPoint(lat, lng) {
    let x = PAD_X + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (MAP_W - PAD_X * 2);
    let y = PAD_Y + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (MAP_H - PAD_Y * 2);

    // Smooth radial fisheye expansion around downtown so dense CBD interchanges stay legible
    const cx = PAD_X + ((CENTER_LNG - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (MAP_W - PAD_X * 2);
    const cy = PAD_Y + ((LAT_MAX - CENTER_LAT) / (LAT_MAX - LAT_MIN)) * (MAP_H - PAD_Y * 2);
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      const radius = 145;
      const boost = 1 + 0.95 * Math.exp(-(dist * dist) / (2 * radius * radius));
      x = cx + dx * boost;
      y = cy + dy * boost;
    }
    return { x, y };
  }

  function codeToLine(code) {
    const prefix = code.slice(0, 2);
    return prefix === 'CG' ? 'EW' : prefix;
  }

  // Build station objects
  const STATIONS = {};
  const STATION_LIST = RAW_STATIONS.map((s) => {
    const pos = projectPoint(s.lat, s.lng);
    const lines = [];
    for (const c of s.codes) {
      const ln = codeToLine(c);
      if (!lines.includes(ln)) lines.push(ln);
    }
    const station = {
      id: s.id,
      name: s.name,
      codes: s.codes.slice(),
      lines,
      lat: s.lat,
      lng: s.lng,
      x: pos.x,
      y: pos.y
    };
    STATIONS[station.id] = station;
    return station;
  });

  // Deterministic overlap relaxation to guarantee readable minimum spacing (>= 13px)
  const MIN_DIST = 13.5;
  for (let iter = 0; iter < 90; iter++) {
    for (let i = 0; i < STATION_LIST.length; i++) {
      for (let j = i + 1; j < STATION_LIST.length; j++) {
        const a = STATION_LIST[i];
        const b = STATION_LIST[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d < MIN_DIST) {
          if (d < 0.01) {
            dx = 1;
            dy = 0.3;
            d = Math.hypot(dx, dy);
          }
          const push = (MIN_DIST - d) * 0.52;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
  }
  for (const s of STATION_LIST) {
    s.x = Math.round(s.x * 10) / 10;
    s.y = Math.round(s.y * 10) / 10;
  }

  const ISLAND_PATHS = RAW_ISLAND_POLYGONS.map((poly) =>
    poly
      .map((pt, idx) => {
        const p = projectPoint(pt[0], pt[1]);
        return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );

  // Build adjacency and edges (supporting multi-line shared corridors like City Hall <-> Raffles Place)
  const ADJACENCY = {};
  const EDGES = [];
  const edgeKeys = new Set();

  for (const s of STATION_LIST) {
    ADJACENCY[s.id] = [];
  }

  for (const seq of LINE_SEQUENCES) {
    const arr = seq.stations;
    for (let i = 0; i < arr.length - 1; i++) {
      const a = arr[i];
      const b = arr[i + 1];
      if (!STATIONS[a] || !STATIONS[b]) {
        throw new Error(`Unknown station in LINE_SEQUENCES: ${a} -> ${b}`);
      }
      if (!ADJACENCY[a].includes(b)) ADJACENCY[a].push(b);
      if (!ADJACENCY[b].includes(a)) ADJACENCY[b].push(a);

      const pair = a < b ? `${a}|${b}` : `${b}|${a}`;
      const key = `${pair}|${seq.line}`;
      if (!edgeKeys.has(key)) {
        edgeKeys.add(key);
        EDGES.push({ from: a, to: b, line: seq.line, pair });
      }
    }
  }

  const MRT_DATA = {
    MAP_WIDTH: MAP_W,
    MAP_HEIGHT: MAP_H,
    LINES,
    STATIONS,
    STATION_LIST,
    LINE_SEQUENCES,
    ADJACENCY,
    EDGES,
    ISLAND_PATHS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MRT_DATA;
  }
  if (root) {
    root.MRT_DATA = MRT_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
