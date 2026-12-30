// One family of symbols for the maps, the street and every button. Each is drawn on a
// 24-unit grid as [filled shapes, lines, line width]: a flat silhouette in one colour, soft
// corners from a thin stroke of the same colour, and gaps of at least 1.4 units so that it
// still reads at 14 px. Shapes that touch must not overlap: overlaps are holes (evenodd).
const ring=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`
export const art={
  // Places
  temple:['M12 .9L13 4H11ZM12 4.2C13 6.5 15 7.9 18.3 8.3L17.3 10.2H6.7L5.7 8.3C9 7.9 11 6.5 12 4.2ZM9 11.6H15C16.2 13.7 18.8 14.9 22.5 15.3L21.2 17.5H2.8L1.5 15.3C5.2 14.9 7.8 13.7 9 11.6ZM5.3 18.9H9.8V22.5H5.3ZM14.2 18.9H18.7V22.5H14.2Z'],
  stupa:['M12 .8L14.2 4.6H9.8ZM8.7 5.9H15.3V9.3H8.7ZM3.8 17.8C3.8 13.3 6.8 10.8 12 10.8S20.2 13.3 20.2 17.8ZM1.8 19.5H22.2V22.3H1.8Z'],
  palace:['M12 2L22.2 7.6V9.8H1.8V7.6ZM3.4 11.4H6.4V18H3.4ZM10.5 11.4H13.5V18H10.5ZM17.6 11.4H20.6V18H17.6ZM1.8 19.6H22.2V22.2H1.8Z'],
  gate:['M12 1.8C13.2 4.5 16.8 6 22.5 6.2L20.9 9.3H3.1L1.5 6.2C7.2 6 10.8 4.5 12 1.8ZM4 11H20V22.2H16V17.5C16 15.2 14.3 13.8 12 13.8S8 15.2 8 17.5V22.2H4Z'],
  tower:['M12 .8L14.8 5.6H9.2ZM7.6 7.1H16.4V9.4H7.6ZM9.4 11H14.6L15.7 18.8H8.3ZM6 20.3H18V22.6H6Z'],
  clock:['M12 .8L18.5 5.8H5.5ZM6 7.3H18V18H6ZM12 9A3.7 3.7 0 1 0 12 16.4A3.7 3.7 0 1 0 12 9ZM11.4 10.3H12.6V12.2H14.3V13.4H11.4ZM4.5 19.5H19.5V22.5H4.5Z'],
  market:['M5 2.3H19L22.2 8.8C22.2 10.6 21 11.7 19.6 11.7S17.1 10.7 17.1 9.2C17.1 10.7 16 11.7 14.6 11.7S12 10.7 12 9.2C12 10.7 10.8 11.7 9.4 11.7S6.9 10.7 6.9 9.2C6.9 10.7 5.8 11.7 4.4 11.7S1.8 10.6 1.8 8.8ZM3.8 13.6H6.5V16.3H17.5V13.6H20.2V22H3.8Z'],
  mosque:['M12 2.5C12.5 5.6 17.6 6.7 17.6 11.3C17.6 12.3 17.3 13.2 16.8 13.9H7.2C6.7 13.2 6.4 12.3 6.4 11.3C6.4 6.7 11.5 5.6 12 2.5ZM6.6 15.5H17.4V22.2H14.3V20.1C14.3 18.7 13.3 17.8 12 17.8S9.7 18.7 9.7 20.1V22.2H6.6ZM3 4L4.5 7.5V22.2H1.5V7.5ZM21 4L22.5 7.5V22.2H19.5V7.5Z'],
  park:['M12 1.6C15 1.6 17 3.6 17.1 6C19.6 6.5 21 8.5 21 10.7C21 13.7 18.7 15.7 15.9 15.7H8.1C5.3 15.7 3 13.7 3 10.7C3 8.5 4.4 6.5 6.9 6C7 3.6 9 1.6 12 1.6ZM10.5 17H13.5V22.3H10.5Z'],
  zoo:['M12 11.2C15.2 11.2 18.6 15 18.6 18.3C18.6 20.6 17 21.7 15.2 21.5C13.9 21.3 13.2 20.9 12 20.9S10.1 21.3 8.8 21.5C7 21.7 5.4 20.6 5.4 18.3C5.4 15 8.8 11.2 12 11.2ZM8.7 2.2C10.2 2.2 11 3.9 11 5.7S10.2 8.9 8.7 8.9S6.3 7.5 6.3 5.7S7.2 2.2 8.7 2.2ZM15.3 2.2C16.8 2.2 17.7 3.9 17.7 5.7S16.8 8.9 15.3 8.9S13 7.5 13 5.7S13.8 2.2 15.3 2.2ZM3.7 8.2C5.1 8.2 6 9.7 6 11.2S5.2 13.9 3.8 13.9S1.5 12.5 1.5 11S2.3 8.2 3.7 8.2ZM20.3 8.2C21.7 8.2 22.5 9.5 22.5 11S21.6 13.9 20.2 13.9S18 12.7 18 11.2S18.9 8.2 20.3 8.2Z'],
  stadium:['M12 7.5C18.2 7.5 22.5 10.4 22.5 14.2S18.2 21.2 12 21.2S1.5 18 1.5 14.2S5.8 7.5 12 7.5ZM12 10.3C7.8 10.3 5 11.9 5 14.1S7.8 18.2 12 18.2S19 16.3 19 14.1S16.2 10.3 12 10.3ZM8 13H16V15.5H8ZM5 1.7L9.5 3.3L6.3 4.9V7.7H5ZM17.7 1.7L22.2 3.3L19 4.9V7.7H17.7Z'],
  airport:['M2.3 9.3L4.2 8.7L6.9 10.7L11.2 9.4L6.3 3.3L8.7 2.6L15.7 8L19.7 6.8C21.2 6.4 22.5 6.9 22.7 7.9S22 9.9 20.5 10.3L6.3 14.4C5.4 14.7 4.7 14.4 4.2 13.6ZM1.8 18.8H22.2V21.6H1.8Z'],
  viewpoint:['M8.9 6L12.8 13.3L15.6 9.3L22.6 20.7H1.4ZM17.8 2.1A2.7 2.7 0 1 1 17.8 7.5A2.7 2.7 0 1 1 17.8 2.1Z'],
  mandala:['M12 1.5L15.1 4.6H19.4V8.9L22.5 12L19.4 15.1V19.4H15.1L12 22.5L8.9 19.4H4.6V15.1L1.5 12L4.6 8.9V4.6H8.9ZM12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7ZM12 9.7A2.3 2.3 0 1 1 12 14.3A2.3 2.3 0 1 1 12 9.7Z'],
  food:['M2 13.2H22C22 17.6 19.3 20 16.5 20.9V22.2H7.5V20.9C4.7 20 2 17.6 2 13.2Z','M8 9.8C6.5 7.8 9.3 6.6 8 3.8M12.5 9.8C11 7.8 13.8 6.6 12.5 3.8M17 9.8C15.5 7.8 18.3 6.6 17 3.8',1.7],
  hospital:['M8.6 2H15.4V8.6H22V15.4H15.4V22H8.6V15.4H2V8.6H8.6Z'],
  // Vehicles
  car:['M7.5 4.2H16.5C17.5 4.2 18.2 4.7 18.6 5.6L20.3 9.9C21.4 10.3 22 11.2 22 12.3V18.2H2V12.3C2 11.2 2.6 10.3 3.7 9.9L5.4 5.6C5.8 4.7 6.5 4.2 7.5 4.2ZM7.9 6.7L6.6 10.1H17.4L16.1 6.7ZM4.6 13H7.9V15.3H4.6ZM16.1 13H19.4V15.3H16.1ZM2.9 19.5H6.7V21.6H2.9ZM17.3 19.5H21.1V21.6H17.3Z'],
  taxi:['M8.3 .9H15.7V4.3H8.3ZM7.5 5.8H16.5C17.5 5.8 18.2 6.3 18.6 7.2L20.3 11.2C21.4 11.6 22 12.4 22 13.4V19H2V13.4C2 12.4 2.6 11.6 3.7 11.2L5.4 7.2C5.8 6.3 6.5 5.8 7.5 5.8ZM7.9 8.2L6.6 11.3H17.4L16.1 8.2ZM4.6 14H7.9V16.2H4.6ZM16.1 14H19.4V16.2H16.1ZM2.9 20.3H6.7V22.4H2.9ZM17.3 20.3H21.1V22.4H17.3Z'],
  bus:['M6.3 1.6H17.7C19.5 1.6 20.7 2.8 20.7 4.6V19.2H3.3V4.6C3.3 2.8 4.5 1.6 6.3 1.6ZM6 6.2V12.4H18V6.2ZM5.8 14.7H8.6V16.9H5.8ZM15.4 14.7H18.2V16.9H15.4ZM4.5 20.5H8.1V22.6H4.5ZM15.9 20.5H19.5V22.6H15.9Z'],
  truck:['M2 4.5H13.7V16.8H2ZM15.3 8.2H19.2L22.3 12.2V16.8H15.3ZM6 18.2A2.2 2.2 0 1 1 6 22.6A2.2 2.2 0 1 1 6 18.2ZM18 18.2A2.2 2.2 0 1 1 18 22.6A2.2 2.2 0 1 1 18 18.2Z'],
  bike:['M6.6 9.2H11.2L12.8 10.6L16 8.6L17.7 13.2L13.8 17.4H9.6L7.9 13.6L3.1 12.4Z',ring(5,17.5,3.3)+ring(19,17.5,3.3)+'M19 17.5L15.4 6.3H18.4',2],
  bicycle:['',ring(5.6,16,4.1)+ring(18.4,16,4.1)+'M5.6 16L9.3 9.2H16.3L12.3 16H5.6M9.3 9.2L12.3 16M18.4 16L15.8 6H18.8M7.2 6.7H11',1.75],
  rickshaw:['M2.3 11.4C2.3 6.2 6.2 3 12.4 3L10.8 11.4ZM2.3 13H12.3L13.4 16.3H12.4C11.9 14.9 10.5 14 8.8 14.2C7.2 14.4 5.9 15.3 5.5 16.7H3Z',ring(8.9,18.8,2.6)+ring(19.2,18,3.2)+'M12.5 15.5H16M19.2 18L16.6 8.8H19.4',1.9],
  heli:['M12.5 7.7C18 7.7 22.3 10.6 22.3 14C22.3 16 20.9 17.1 18.5 17.1H12.3C9.6 17.1 8.3 15.8 7.5 13.3L1.6 11.2V7.5H3.5L5 9.5L9.4 9.9C10.2 8.5 11 7.7 12.5 7.7ZM14.7 10V13.4H19.6C19.4 11.5 17.5 10.2 14.7 10Z','M5.5 3.6H21M13.3 3.6V7M8.5 20.8H20.5M11.5 17.5V20.5M17 17.5V20.5',1.8],
  plane:['M12 1.2C13.1 1.2 13.9 2.5 13.9 4.3V8.6L22.5 14.2V16.8L13.9 14V18.7L16.7 20.9V22.7L12 21.5L7.3 22.7V20.9L10.1 18.7V14L1.5 16.8V14.2L10.1 8.6V4.3C10.1 2.5 10.9 1.2 12 1.2Z'],
  parked:['M5.5 2H18.5C20.7 2 22 3.3 22 5.5V18.5C22 20.7 20.7 22 18.5 22H5.5C3.3 22 2 20.7 2 18.5V5.5C2 3.3 3.3 2 5.5 2ZM8.3 6V18H11.1V14.2H12.8C15.5 14.2 17.2 12.6 17.2 10.1S15.5 6 12.8 6ZM11.1 8.5H12.5C13.7 8.5 14.3 9.1 14.3 10.1S13.7 11.7 12.5 11.7H11.1Z'],
  garage:['M12 1.8L22.2 7.8V22H18.6V11.5H5.4V22H1.8V7.8ZM7.2 13.4H16.8V15.5H7.2ZM7.2 16.9H16.8V19H7.2ZM7.2 20.4H16.8V22H7.2Z'],
  // Games
  football:['M12 1.5A10.5 10.5 0 1 0 12 22.5A10.5 10.5 0 1 0 12 1.5ZM12 4A8 8 0 1 1 12 20A8 8 0 1 1 12 4ZM12 8.2L15.8 11L14.3 15.4H9.7L8.2 11Z','M12 4.5V8M16 11L19 9.8M14.5 15.6L16.4 18.2M9.5 15.6L7.6 18.2M8 11L5 9.8',1.5],
  kite:['M13.5 1.2L22.3 9.8L13.5 18.4L4.7 9.8ZM13.5 4.3L8 9.8H13.5ZM13.5 9.8V15.3L19 9.8Z','M12.7 18.5C11.5 21.5 7.5 18 5.8 20.2C4.7 21.6 3.300 21.800 2 21.200',1.6],
  carrom:['M2 2H22V22H2ZM4.6 4.6V19.4H19.4V4.6ZM12 8.200A3.800 3.800 0 1 1 12 15.800A3.800 3.800 0 1 1 12 8.200ZM6.600 5.700A1.200 1.200 0 1 1 6.600 8.100A1.200 1.200 0 1 1 6.600 5.700ZM17.400 15.900A1.200 1.200 0 1 1 17.400 18.300A1.200 1.200 0 1 1 17.400 15.900Z'],
  shuttle:['M12 16.300C14.500 16.300 16 17.500 16 19.200S14.300 22.500 12 22.500S8 20.900 8 19.200S9.500 16.300 12 16.300ZM4 3.200L8.200 14.700H15.800L20 3.200L16.400 1.800L15 8.500L13.600 1.500H10.400L9 8.500L7.600 1.800Z'],
  // Jobs
  delivery:['M4 2.8H9.2V8.3H1.8ZM14.8 2.8H20L22.2 8.3H14.8ZM10.7 2.8H13.3V8.3H10.7ZM2.2 9.9H9.2V16L12 13.8L14.8 16V9.9H21.8V21.5H2.2Z'],
  race:['M2.3 1.5H4.9V22.5H2.3ZM6.5 3H11.8V8H6.5ZM17.1 3H22.4V8H17.1ZM11.8 8H17.1V13H11.8ZM6.5 13H11.8V18H6.5ZM17.1 13H22.4V18H17.1Z','M6.5 3H22.4V18H6.5Z',.9],
  photo:['M8.6 3.2H15.4L17.2 6H20C21.5 6 22.3 6.9 22.3 8.3V18.5C22.3 19.9 21.5 20.8 20 20.8H4C2.5 20.8 1.7 19.9 1.7 18.5V8.3C1.7 6.9 2.5 6 4 6H6.8ZM12 8.2A4.9 4.9 0 1 0 12 18A4.9 4.9 0 1 0 12 8.2ZM12 10.7A2.4 2.4 0 1 1 12 15.5A2.4 2.4 0 1 1 12 10.7Z'],
  fare:['M9.3 1.7A3 3 0 1 1 9.3 7.7A3 3 0 1 1 9.3 1.7ZM5.8 9.2H12.3L17.3 3L19.6 4.7L13.8 12.5V22.3H10.2V16.8H8.5V22.3H4.9V15.5L3 15V11.5C3 10 4.2 9.2 5.8 9.2Z'],
  flight:['M12 6.3A5 5 0 1 0 12 16.3A5 5 0 1 0 12 6.3ZM12 8.9A2.4 2.4 0 1 1 12 13.7A2.4 2.4 0 1 1 12 8.9ZM.8 6.7C3 7.7 4.3 7.8 5.9 7.8C5.5 8.8 5.4 9.6 5.4 10.3C3.5 10.3 1.8 9.3 .8 6.7ZM2 11.5C3.2 12.1 4.3 12.2 5.5 12.2C5.7 13.2 6 14 6.5 14.7C4.4 14.9 2.7 13.7 2 11.5ZM23.2 6.7C21 7.7 19.7 7.8 18.1 7.8C18.5 8.8 18.6 9.6 18.6 10.3C20.5 10.3 22.2 9.3 23.2 6.7ZM22 11.5C20.8 12.1 19.7 12.2 18.5 12.2C18.3 13.2 18 14 17.5 14.7C19.6 14.9 21.3 13.7 22 11.5Z'],
  story:['M4.5 2.5H19.5C21.2 2.5 22.2 3.6 22.2 5.2V14.6C22.2 16.2 21.2 17.3 19.5 17.3H13.2L7 22.3V17.3H4.5C2.8 17.3 1.8 16.2 1.8 14.6V5.2C1.8 3.6 2.8 2.5 4.5 2.5ZM10.6 4.9L11 11H13L13.4 4.9ZM12 12.3A1.5 1.5 0 1 0 12 15.3A1.5 1.5 0 1 0 12 12.3Z'],
  fight:['M6.8 2.3H8.3C9.4 2.3 10 3 10 4V9.2H5V4C5 3 5.7 2.3 6.8 2.3ZM12.6 1.700H13.300C14.400 1.700 15 2.400 15 3.400V9.200H11.500V3.400C11.500 2.400 11.900 1.700 12.600 1.700ZM17.600 2.300H18.500C19.600 2.300 20.200 3 20.200 4V9.200H16.500V4C16.500 3 16.900 2.300 17.600 2.300ZM4.700 10.800H13.500C14.700 10.800 15.400 11.500 15.400 12.500S14.700 14.200 13.500 14.200H9.700C9.400 15.900 8 17 5.800 17.100C4 16 3.200 14.600 3.200 12.600C3.200 11.500 3.800 10.800 4.700 10.800ZM17.100 10.800H20.200C20.800 14.300 20.200 16.500 18.300 18.200V22.300H7V18.700C9.300 18.300 10.700 17.300 11.300 15.800H13.700C15.900 15.800 17.200 14.500 17.200 12.500Z'],
  momo:['M12 4C12.9 4 13.5 4.7 13.3 5.6C19 6.7 22.3 10.9 22.3 15.3C22.3 18.5 18.2 20.5 12 20.5S1.7 18.5 1.7 15.3C1.7 10.9 5 6.7 10.7 5.6C10.5 4.7 11.1 4 12 4ZM11.2 8.2C10.5 10.5 10.7 12.5 11.2 15H12.8C13.3 12.5 13.5 10.5 12.8 8.2ZM7.9 9.3C6.2 11 5.5 12.8 5.4 15.2L7.1 15.5C7.3 13.2 7.9 11.6 9.2 10.1ZM16.1 9.3L14.8 10.1C16.1 11.6 16.7 13.2 16.9 15.5L18.6 15.2C18.5 12.8 17.8 11 16.1 9.3Z'],
  walk:['M13.3 .9A2.5 2.5 0 1 1 13.3 5.9A2.5 2.5 0 1 1 13.3 .9Z','M12.3 8.5L10.8 14.3L15 17.5L16.3 22M10.8 14.3L9.3 18.3L5.8 21.8M12.3 8.5L7.2 10.5L5.8 14.3M12.3 8.5L15.3 11.8L19.3 12.8',2.7],
  wonders:['M12 1.5L15.2 8.3L22.6 9.2L17.2 14.3L18.6 21.7L12 18.1L5.4 21.7L6.8 14.3L1.4 9.2L8.8 8.3Z'],
  flags:['M2.5 7.2L8 8.9L6.6 16.3L1.5 14.7ZM9.3 9.2H14.7V16.8H9.3ZM16 8.9L21.5 7.2L22.5 14.7L17.4 16.3Z','M1.8 4C6.5 7 17.5 7 22.2 4',1.7],
  // People and the way
  friend:['M12 2.2A4.7 4.7 0 1 1 12 11.6A4.7 4.7 0 1 1 12 2.2ZM12 13.3C17.3 13.3 21 16.4 21 21.8H3C3 16.4 6.7 13.3 12 13.3Z'],
  friends:['M9 3.7A4 4 0 1 1 9 11.7A4 4 0 1 1 9 3.7ZM9 13.3C13.3 13.3 16.3 16 16.3 20.5H1.7C1.7 16 4.7 13.3 9 13.3ZM15.5 4.1C18.3 3.2 20.5 5 20.5 7.6S18.3 11.9 15.5 11.1C16.8 9 16.8 6.3 15.5 4.1ZM17.2 13.3C20.5 13.8 22.5 16.5 22.5 20.5H18.7C18.7 17.5 18.3 15.3 17.2 13.3Z'],
  marker:['M12 1.2C16.9 1.2 20.3 4.7 20.3 9.2C20.3 14.7 15.5 18.3 12 23C8.5 18.3 3.7 14.7 3.7 9.2C3.7 4.7 7.1 1.2 12 1.2ZM12 5.7A3.5 3.5 0 1 0 12 12.7A3.5 3.5 0 1 0 12 5.7Z'],
  goal:['M12 1.5A10.5 10.5 0 1 0 12 22.5A10.5 10.5 0 1 0 12 1.5ZM12 4.7A7.3 7.3 0 1 1 12 19.3A7.3 7.3 0 1 1 12 4.7ZM12 7.7A4.3 4.3 0 1 0 12 16.3A4.3 4.3 0 1 0 12 7.7Z'],
  player:['M12 1.5L21 21.5L12 17.2L3 21.5Z'],
  locked:['M4.5 10.5H19.5V22H4.5ZM12 13.8A1.7 1.7 0 0 0 11 16.8V19H13V16.8A1.7 1.7 0 0 0 12 13.8Z','M7.7 10V7C7.7 4.3 9.5 2.7 12 2.7S16.3 4.3 16.3 7V10',2.5],
  // Buttons
  map:['M1.8 5.2L7.5 2.6V18.5L1.8 21.1ZM9.2 2.6L14.8 5.3V21.3L9.2 18.6ZM16.5 5.3L22.2 2.7V18.6L16.5 21.2Z'],
  view:['M12 5C17 5 20.7 8.2 22.7 12C20.7 15.8 17 19 12 19S3.3 15.8 1.3 12C3.3 8.2 7 5 12 5ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8ZM12 10.5A1.5 1.5 0 1 1 12 13.5A1.5 1.5 0 1 1 12 10.5Z'],
  go:['M6 2.6L20.5 12L6 21.4Z'],
  pause:['M5 3H9.7V21H5ZM14.3 3H19V21H14.3Z'],
  stop:['M4 4H20V20H4Z'],
  reset:['M2.5 3V10.5H10Z','M5.2 8.5A8.2 8.2 0 1 1 4 14',2.6],
  close:['','M4.8 4.8L19.2 19.2M19.2 4.8L4.8 19.2',2.9],
  check:['','M3.5 12.5L9.3 18.5L20.5 5.5',3],
  arrow:['M12 2L20.5 11.2H14.5V22H9.5V11.2H3.5Z'],
  jump:['M12 1.8L19.5 9.5H14.3V15.5H9.7V9.5H4.5ZM3.5 18.5H20.5V21.5H3.5Z'],
  next:['','M8 3.5L16.5 12L8 20.5',3],
  back:['','M16 3.5L7.5 12L16 20.5',3],
  stats:['M2.5 13H6.5V21H2.5ZM10 8H14V21H10ZM17.5 3H21.5V21H17.5Z'],
  help:['M10.3 18.5H13.7V21.8H10.3Z','M7.3 7.8C7.3 5 9.3 3.3 12 3.3S16.7 5 16.7 7.5C16.7 10.7 12 10.9 12 15',2.9],
  sun:['M12 6.7A5.3 5.3 0 1 1 12 17.3A5.3 5.3 0 1 1 12 6.7Z','M12 1.7V3.2M12 20.8V22.3M1.7 12H3.2M20.8 12H22.3M4.7 4.7L5.7 5.7M18.3 18.3L19.3 19.3M4.7 19.3L5.7 18.3M18.3 5.7L19.3 4.7',2.2],
  moon:['M10 2.2C7.3 9 13 16.7 21.5 14.7C19.7 19.2 16 21.8 11.7 21.8C6.3 21.8 2.2 17.7 2.2 12.3C2.2 7.5 5.4 3.5 10 2.2Z'],
  dawn:['M12 9.5A6 6 0 0 1 18 15.5H6A6 6 0 0 1 12 9.5ZM1.8 18H22.2V20.5H1.8Z','M12 3.3V5.7M3.7 6.7L5.3 8.3M20.3 6.7L18.7 8.3',2.2],
  dusk:['M12 9.5A6 6 0 0 1 18 15.5H6A6 6 0 0 1 12 9.5ZM1.8 18H22.2V20.5H1.8ZM12 7.7L8.5 3.5H15.5Z'],
  cloud:['M6.8 19.5C3.9 19.5 1.8 17.4 1.8 14.8S3.7 10.2 6.3 10C7.1 6.9 9.5 5 12.5 5C16.2 5 18.8 7.5 19.1 10.9C21 11.4 22.3 13 22.3 15.1C22.3 17.6 20.4 19.5 17.8 19.5Z'],
  haze:['M12 3.5A6 6 0 0 1 18 9.5H6A6 6 0 0 1 12 3.5ZM1.8 12H22.2V14.3H1.8ZM5 16H19V18.3H5ZM8 20H16V22.2H8Z'],
  rain:['M6.8 14C3.9 14 1.8 12.1 1.8 9.8S3.7 5.7 6.3 5.5C7.1 2.9 9.5 1.2 12.5 1.2C16.2 1.2 18.8 3.3 19.1 6.3C21 6.7 22.3 8.2 22.3 10C22.3 12.3 20.4 14 17.8 14Z','M7.5 17L6 21.5M12.7 17L11.2 21.5M17.9 17L16.4 21.5',2.2],
  drizzle:['M6.8 14C3.9 14 1.8 12.1 1.8 9.8S3.7 5.7 6.3 5.5C7.1 2.9 9.5 1.2 12.5 1.2C16.2 1.2 18.8 3.3 19.1 6.3C21 6.7 22.3 8.2 22.3 10C22.3 12.3 20.4 14 17.8 14Z','M8.5 17.5L7.9 19.3M15.5 17.5L14.9 19.3',2.2],
  fog:['','M3 5.5H15M18.5 5.5H21M3 10H7M10.5 10H21M3 14.5H17M20.5 14.5H21M3 19H9M12.5 19H21',2.3],
  noise:['M2 8.5H6.2L12 3.5V20.5L6.2 15.5H2Z','M15.5 8.3C17.3 10.4 17.3 13.6 15.5 15.7M18.7 5.3C22 9.2 22 14.8 18.7 18.7',2.2],
  quiet:['M2 8.5H6.2L12 3.5V20.5L6.2 15.5H2Z','M15.8 9L21.8 15M21.8 9L15.8 15',2.3],
  horn:['M2 9H5.5L15.5 4V18.5L5.5 14H2ZM5.3 15.7L9 17.3V21.5H5.8Z','M18.5 7.5C20.3 9.7 20.3 12.8 18.5 15',2.2],
  radio:['M2 9.5H22V21.5H2ZM16.5 12.2A3.3 3.3 0 1 0 16.5 18.8A3.3 3.3 0 1 0 16.5 12.2ZM4.5 12.3V14.3H10.5V12.3ZM4.5 16.7V18.7H10.5V16.7Z','M5 7.5L18.5 2.5',2.2],
  chat:['M4.5 3H19.5C21.2 3 22.2 4.1 22.2 5.7V14.3C22.2 15.9 21.2 17 19.5 17H11L5.5 21.8V17H4.5C2.8 17 1.8 15.9 1.8 14.3V5.7C1.8 4.1 2.8 3 4.5 3ZM6.5 8.5V11.5H9V8.5ZM10.8 8.5V11.5H13.2V8.5ZM15 8.5V11.5H17.5V8.5Z'],
  wave:['M7.5 11.5V5.3C7.5 4.2 8.2 3.5 9.1 3.5S10.6 4.2 10.6 5.3V9.7H11.3V3.2C11.3 2.1 12 1.5 12.9 1.5S14.4 2.1 14.4 3.2V9.7H15.1V4.7C15.1 3.6 15.8 3 16.6 3S18.1 3.6 18.1 4.7V11H18.8V7.7C18.8 6.7 19.4 6.1 20.1 6.1S21.5 6.7 21.5 7.7V14.5C21.5 19.5 18.7 22.5 14.5 22.5C11.2 22.5 9.3 21 7.7 18.3L3.2 12.3C2.5 11.3 2.7 10.3 3.5 9.7S5.3 9.4 6 10.2Z'],
  guard:['M12 1.5L21 4.7V11.5C21 16.7 17.5 20.5 12 22.7C6.5 20.5 3 16.7 3 11.5V4.7ZM12 4.7V19.4C15.8 17.5 18.2 14.9 18.2 11.5V6.7Z'],
  search:['','M10.3 3.3A7 7 0 1 0 10.3 17.3A7 7 0 1 0 10.3 3.3ZM15.5 15.5L21 21',2.9],
  gear:['M10 1.7H14L14.6 4.7L16.7 5.6L19.2 3.9L22 6.7L20.3 9.3L21.2 11.3V12.7L20.3 14.7L22 17.3L19.2 20.1L16.7 18.4L14.6 19.3L14 22.3H10L9.4 19.3L7.3 18.4L4.8 20.1L2 17.3L3.7 14.7L2.8 12.7V11.3L3.7 9.3L2 6.7L4.8 3.9L7.3 5.6L9.4 4.7ZM12 8.2A3.8 3.8 0 1 0 12 15.8A3.8 3.8 0 1 0 12 8.2Z'],
  outfit:['M8.3 2.5C8.9 4.5 10.2 5.5 12 5.5S15.1 4.5 15.7 2.5L22.3 6L20 11.5L17.5 10.5V21.5H6.5V10.5L4 11.5L1.7 6Z'],
  layers:['M12 2L22.5 7.8L12 13.6L1.5 7.8Z','M2.5 12.5L12 17.7L21.5 12.5M2.5 16.8L12 22L21.5 16.8',1.9],
  north:['M12 1.5L19 21.5L12 17.5L5 21.5Z'],
  health:['M12 21.5C5 16.5 1.7 12.7 1.7 8.5C1.7 5.2 4 3 6.9 3C9 3 10.9 4.1 12 6C13.1 4.1 15 3 17.1 3C20 3 22.3 5.2 22.3 8.5C22.3 12.7 19 16.5 12 21.5Z'],
  live:['M12 9.3A2.7 2.7 0 1 1 12 14.7A2.7 2.7 0 1 1 12 9.3Z','M7 7A7 7 0 0 0 7 17M17 7A7 7 0 0 1 17 17M4 4A11.3 11.3 0 0 0 4 20M20 4A11.3 11.3 0 0 1 20 20',2]
}
/*city*/// Pokhara: petrol, boat, glider, cable, cave, falls, bridge.
if(globalThis.POKHARA)Object.assign(art,{
  fuel:['M4.2 2H13.8C14.9 2 15.5 2.700 15.500 3.700V20.200H17V22.500H1.500V20.200H2.700V3.700C2.700 2.700 3.200 2 4.200 2ZM5.300 4.700V10H12.900V4.700Z','M16.300 5.500L20.300 9V17.300C20.300 19.800 17.300 19.800 17.300 17.300V13.300H16',1.8],
  boat:['M1.200 13.300C5 15 8.500 15.500 12 15.500S19 15 22.800 13.300C21.800 17.300 19 19.800 15.500 19.800H8.500C5 19.800 2.200 17.300 1.200 13.300ZM5.500 12.200L12 3.500L18.500 12.200C14.300 13.300 9.700 13.300 5.500 12.200Z','M2 22.500C4 21.300 6 21.300 8 22.500S12 23.700 14 22.500S18 21.300 20 22.500',1.4],
  glider:['M12 1.800C18.200 1.800 22.600 5 22.800 9.500C20.800 8.200 18.900 8 17.100 9C15.600 7.600 13.900 7 12 7S8.400 7.600 6.900 9C5.100 8 3.200 8.200 1.200 9.500C1.400 5 5.800 1.800 12 1.800ZM12 16A2.200 2.200 0 1 1 12 20.400A2.200 2.200 0 1 1 12 16ZM8.300 21H15.700V23H8.300Z','M2.800 10L11 16.500M21.200 10L13 16.500M7.300 10L11.300 15.500M16.700 10L12.700 15.500',1.1],
  cable:['M8 8.500H16V11L18.500 13V21.500H5.500V13L8 11ZM8 14.200V17.500H16V14.200Z','M1.500 3L22.500 8.500M12 6V9',1.900],
  cave:['M1.500 21.500C1.500 9.500 5.500 3 12 3S22.500 9.500 22.500 21.500H17.500C17.500 15 15.500 11.500 12 11.500S6.500 15 6.500 21.500Z'],
  falls:['M1.800 3H8.500V21.500H1.800ZM15.500 3H22.200V21.500H15.500Z','M10.500 3V17M13.500 3V17M9.800 21C11 19.500 13 19.500 14.200 21',1.6],
  bridge:['M1 9H23V12H1ZM2.500 13.500H6.500V21.500H2.500ZM17.500 13.500H21.500V21.500H17.500Z','M3 8.500C6 3.500 18 3.500 21 8.500M8.500 18.500C10 17.500 11 17.500 12 18.500S14.500 19.500 15.500 18.500',1.7]
})
/*end*/// What a colour means. Every kind also has its own silhouettes, so colour is never alone.
// The colours of the lobby: chalk, turmeric, enamel blue, leaf and sindoor on dark lacquer.
export const tint={place:'#f4ead2',job:'#f7b71d',vehicle:'#7fc4ee',friend:'#7fd79c',care:'#ff6a50',goal:'#f7b71d',night:'#17110e',faint:'#a3937f'}
// The same meanings on the light map of the day.
export const dayTint={place:'#3b2419',job:'#a84a06',vehicle:'#10467a',friend:'#1d6653',care:'#c9301c',goal:'#c9301c',night:'#fbf4e2',faint:'#7b6a57'}
const care=new Set(['hospital','health'])
const cars=new Set(['car','taxi','bus','truck','bike','bicycle','rickshaw','heli','plane','parked','garage'/*city*/,'fuel','boat','glider'/*end*/])
const work=new Set(['delivery','race','photo','fare','flight','story','fight','momo','walk','wonders','flags','football','kite','carrom','shuttle'])
export const kindOf=id=>care.has(id)?'care':cars.has(id)?'vehicle':work.has(id)?'job':id==='friend'||id==='friends'?'friend':id==='goal'?'goal':'place'
export const SOFT=.9

const shapes=new Map()
const shape=id=>{
  let s=shapes.get(id)
  if(!s){
    const [fill,line,w]=art[id]??art.marker
    shapes.set(id,s=[fill&&new Path2D(fill),line&&new Path2D(line),w])
  }
  return s
}
// Straight onto a canvas, centred. `edge` is a rim of the ground colour in screen pixels: it
// keeps a symbol clear of the streets under it without any badge.
export function drawSymbol(c,id,x,y,size,colour=tint[kindOf(id)],edge=0,edgeColour=tint.night){
  const [fill,line,w]=shape(id),k=size/24
  c.save();c.translate(x-size/2,y-size/2);c.scale(k,k)
  c.lineJoin=c.lineCap='round'
  if(edge){
    c.strokeStyle=edgeColour
    if(fill){c.lineWidth=SOFT+2*edge/k;c.stroke(fill);c.fillStyle=edgeColour;c.fill(fill)}
    if(line){c.lineWidth=w+2*edge/k;c.stroke(line)}
  }
  c.fillStyle=c.strokeStyle=colour
  if(fill){c.fill(fill,'evenodd');c.lineWidth=SOFT;c.stroke(fill)}
  if(line){c.lineWidth=w;c.stroke(line)}
  c.restore()
}
// The same, printed once and copied: a frame costs one drawImage a symbol.
const prints=new Map()
export function stampSymbol(c,id,x,y,size,ratio,colour=tint[kindOf(id)],edge=1.6,rim=tint.night){
  const key=id+size+colour+ratio+edge+rim
  let el=prints.get(key)
  const w=Math.ceil(size+2*edge+2)
  if(!el){
    if(prints.size>400)prints.clear()
    el=document.createElement('canvas');el.width=el.height=Math.ceil(w*ratio)
    const g=el.getContext('2d');g.scale(ratio,ratio)
    drawSymbol(g,id,w/2,w/2,size,colour,edge,rim)
    prints.set(key,el)
  }
  c.drawImage(el,x-w/2,y-w/2,el.width/ratio,el.height/ratio)
}
// For the page: {name on the page: id here}. scripts/build.mjs puts these in index.html.
export const sheet=names=>Object.entries(names).map(([name,id])=>{
  const [fill,line,w]=art[id]
  return `<symbol id="${name}" viewBox="0 0 24 24">`+
    (fill?`<path fill="currentColor" stroke="currentColor" stroke-width="${SOFT}" stroke-linejoin="round" fill-rule="evenodd" d="${fill}"/>`:'')+
    (line?`<path fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${line}"/>`:'')+'</symbol>'
}).join('')
// The one chosen thing, as in the lobby: a red card with a gold edge, the symbol in white.
export function chosen(c,id,x,y,size,ratio){
  const h=size/2,r=size*.14
  c.beginPath();c.roundRect(x-h-1.5,y-h-1.5,size+3,size+3,r+1.5);c.fillStyle=tint.night;c.fill()
  c.beginPath();c.roundRect(x-h,y-h,size,size,r);c.fillStyle='#f7b71d';c.fill()
  const e=Math.max(1.5,size*.075)
  c.beginPath();c.roundRect(x-h+e,y-h+e,size-2*e,size-2*e,Math.max(1,r-e*.6));c.fillStyle='#c9301c';c.fill()
  stampSymbol(c,id,x,y,size*.74,ratio,'#fff',0)
}
// ---------- which symbol stands for what ----------
// How a job is shown: the old kinds of work on the new symbols.
export const jobSymbol={story:'story',momo:'momo',taxi:'fare',ring:'race',gully:'race',walk:'walk',photo:'photo',flight:'flight',wonders:'wonders',flags:'flags',fight:'fight',delivery:'delivery'/*two*/,travel:'bus'/*one*/}
const own={'Rani Pokhari':'temple',Kasthamandap:'temple',Swayambhunath:'stupa',Boudhanath:'stupa',Dharahara:'tower','Basantapur Tower':'tower',Ghantaghar:'clock',
  'TU International Cricket Ground, Kirtipur':'stadium','Dasharath Rangasala':'stadium','Tribhuvan International Airport':'airport','Garden of Dreams':'park','Balaju Baisdhara':'park',
  'Central Zoo':'zoo','Maitighar Mandala':'mandala','Singha Durbar':'palace','Narayanhiti Palace Museum':'palace','Gaddi Baithak':'palace',
  'International Convention Centre':'palace','Hotel Annapurna':'palace','Nepali Jame Masjid':'mosque','Pancha Kashmiri Takiya':'mosque','Chobhar Gorge':'viewpoint'}
// One symbol for anything the map, the guide or a sign over the street can show.
export function symbolOf(p){
/*city*/  if(p.symbol)return p.symbol
/*end*/  if(p.job)return jobSymbol[p.job]??'story'
  if(p.friend)return 'friend'
  if(p.group==='game')return p.icon
  if(p.group==='ride')return p.icon==='heli'?'heli':'plane'
  if(own[p.name])return own[p.name]
  if(/Stupa/.test(p.name))return 'stupa'
  if(/Gate|Dhoka$/.test(p.name))return 'gate'
  return {food:'food',market:'market',square:'palace',street:'marker',area:'marker',sight:'viewpoint'}[p.group]??(p.junction||p.goal?'marker':'temple')
}
// For the pictures in the guide and the signs in the street.
export const paintSymbol=(c,p,x,y,size,edge=0)=>drawSymbol(c,symbolOf(p),x,y,size,undefined,edge)
