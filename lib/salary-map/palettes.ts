/**
 * As cores da ilustração de cada mapa, no claro e no escuro (do desenho do dono). São 12 paisagens, então ficam aqui e
 * não nos tokens de `globals.css`; quem escolhe entre o par é a classe `map-layer`, no CSS. O que tem significado na tela
 * (a rota, as paradas) usa os tokens `route-*`.
 */
export type ColorPair = readonly [light: string, dark: string];

const FLOWER_YELLOW: ColorPair = ["#F6CE57", "#F3CC5C"];
const SAIL: ColorPair = ["#FFFFFF", "#F3F6EF"];

export const RIVER_CITY = {
  road: ["#F1F4EC", "#2A5144"],
  block: ["#DDE5D4", "#17342A"],
  roof: ["#FFFFFF", "#315B4C"],
  sideA: ["#C3CFBB", "#12291F"],
  sideB: ["#D3DCCB", "#1D4034"],
  park: ["#D0EBAE", "#22603F"],
  tree: ["#8FC565", "#3C8A56"],
  water: ["#BFE1DA", "#0F3F49"],
  bank: ["#E4F1D3", "#1B4640"],
} as const satisfies Record<string, ColorPair>;

export const BEACH = {
  road: ["#F6F3E8", "#2B4F48"],
  block: ["#EBE6D3", "#1A3833"],
  roof: ["#FFFFFF", "#3A655A"],
  sideA: ["#D3CBB0", "#122A26"],
  sideB: ["#E0D9C2", "#20443D"],
  park: ["#CFEBB0", "#23634A"],
  tree: ["#7FC06A", "#3F9464"],
  water: ["#9FDCE4", "#0F4A5C"],
  shallow: ["#C8EDEE", "#1A6270"],
  sand: ["#F7E3B0", "#6D6440"],
  umbrella: ["#F08A6B", "#E98B6E"],
  foam: SAIL,
} as const satisfies Record<string, ColorPair>;

export const LAKE = {
  road: ["#EEF4F1", "#254B4C"],
  block: ["#D9E6E0", "#163335"],
  roof: ["#FFFFFF", "#32595A"],
  sideA: ["#BCCFC8", "#10272A"],
  sideB: ["#CDDCD6", "#1C3F41"],
  park: ["#C6EBBB", "#1F6148"],
  tree: ["#74C07A", "#3B9168"],
  water: ["#A9DDE6", "#0E455A"],
  shallow: ["#CDEEF0", "#1A5B6C"],
  boat: SAIL,
  sail: ["#F2B35E", "#F2B35E"],
} as const satisfies Record<string, ColorPair>;

export const CANALS = {
  road: ["#F2F1EA", "#2C4A4B"],
  block: ["#E3DFD2", "#18302F"],
  roof: ["#FFFFFF", "#3B5F5C"],
  sideA: ["#D9A988", "#5A3B2E"],
  sideB: ["#E8C5AB", "#7A5441"],
  park: ["#CDE8AE", "#24604A"],
  tree: ["#8CC468", "#418F5E"],
  water: ["#A8D9D5", "#0E4650"],
  boat: ["#7A5441", "#D9A988"],
} as const satisfies Record<string, ColorPair>;

export const HILLS = {
  road: ["#DDEFC4", "#1C4634"],
  slope1: ["#CBE6AC", "#22543D"],
  slope2: ["#B9DC95", "#296147"],
  slope3: ["#A5D07F", "#317052"],
  slope4: ["#93C46C", "#3B805D"],
  trail: ["#F6F7EF", "#0F2A20"],
  pineLight: ["#5FA35A", "#58A873"],
  pineDark: ["#478847", "#3C8357"],
  water: ["#AEDFE0", "#104753"],
  wall: ["#FFFFFF", "#E9E2CF"],
  roof: ["#C98263", "#A9654A"],
  door: ["#DE9C7E", "#C27E60"],
} as const satisfies Record<string, ColorPair>;

export const FIELDS = {
  road: ["#F3EFDD", "#33483A"],
  block: ["#E6E2C6", "#1F382B"],
  crop0: ["#D3E59B", "#3F6B3C"],
  crop1: ["#F2DC8C", "#7C6B33"],
  crop2: ["#BFDD8E", "#2F5F3E"],
  crop3: ["#E9C98A", "#6B5630"],
  crop4: ["#A9D086", "#285238"],
  furrow: ["rgb(255 255 255 / 0.55)", "rgb(255 255 255 / 0.1)"],
  roof: ["#D9775A", "#CB6E52"],
  sideA: ["#FFFFFF", "#EFE8D6"],
  sideB: ["#EFE8D6", "#CFC6AE"],
  park: ["#BFE3A0", "#235840"],
  tree: ["#6FB35B", "#479A5B"],
} as const satisfies Record<string, ColorPair>;

export const VILLAGE = {
  road: ["#F7F0E3", "#3A4636"],
  block: ["#EADFC9", "#25342A"],
  roof: ["#FFFFFF", "#55685A"],
  side: ["#D6C3A0", "#18251E"],
  park: ["#CFE7A8", "#2C6245"],
  tree: ["#8DC263", "#4A9560"],
  flag0: ["#EF7F5F", "#F08F70"],
  flag1: ["#F4C24F", "#F4C24F"],
  flag2: ["#6C7BD0", "#9AA6F0"],
  string: ["#8A7A5C", "#CDBE9C"],
} as const satisfies Record<string, ColorPair>;

export const MOUNTAINS = {
  road: ["#EAF1F2", "#1E3E47"],
  slope1: ["#DDE9EB", "#234853"],
  slope2: ["#D0E1E4", "#2A5460"],
  trail: ["#FFFFFF", "#0F272E"],
  rockLight: ["#B4CBD1", "#35616D"],
  rockDark: ["#90AFB8", "#1A3A44"],
  snow: ["#FFFFFF", "#E8F1F2"],
  snowShade: ["#E3EDEF", "#B7CDD2"],
  pineLight: ["#7FB0A0", "#4E9080"],
  pineDark: ["#5F9686", "#356F62"],
  water: ["#C4E4EE", "#16556B"],
  wall: ["#F6EBDD", "#E9D9C2"],
  roof: ["#FFFFFF", "#E8F1F2"],
  door: ["#C98263", "#C27E60"],
} as const satisfies Record<string, ColorPair>;

export const HARBOR = {
  road: ["#EEF1F1", "#2A454C"],
  block: ["#DCE2E1", "#182F36"],
  roof: ["#FFFFFF", "#3C5B62"],
  sideA: ["#BECAC9", "#10232A"],
  sideB: ["#CED8D7", "#213F47"],
  park: ["#CBE7B4", "#23604C"],
  tree: ["#86C06C", "#419063"],
  water: ["#A5D3DE", "#0D3E52"],
  shallow: ["#C3E4EA", "#175367"],
  container0: ["#EF8B6C", "#E98B6E"],
  container1: ["#5CB99A", "#5CC596"],
  container2: ["#EBC158", "#E5BA60"],
  deck: ["#FFFFFF", "#EEF3F3"],
  hull: ["#3D5D68", "#7FA3AE"],
} as const satisfies Record<string, ColorPair>;

export const GARDENS = {
  road: ["#F5F6EA", "#2B4F3E"],
  block: ["#E3EAD3", "#193528"],
  roof: ["#FFFFFF", "#3C6450"],
  sideA: ["#C9D5B6", "#122A1E"],
  sideB: ["#D7E0C7", "#204433"],
  park: ["#CDEBA6", "#256440"],
  tree: ["#86C25C", "#479A55"],
  flower0: ["#F29BB4", "#F3A0B8"],
  flower1: FLOWER_YELLOW,
  flower2: ["#A89BE8", "#B3A8F0"],
} as const satisfies Record<string, ColorPair>;

export const DUNES = {
  road: ["#F8ECCB", "#4A4530"],
  crest: ["#F2E0B3", "#565036"],
  shade: ["#EAD29B", "#3C3826"],
  trail: ["#FFFDF4", "#26241A"],
  water: ["#8FD6DC", "#14616E"],
  shallow: ["#BCE8E4", "#2A7F88"],
  trunk: ["#A97F55", "#B98F63"],
  palm: ["#6FB35B", "#5FAE6B"],
  wall: ["#FFFFFF", "#EFE6CF"],
  roof: ["#C98263", "#B87052"],
  door: ["#DE9C7E", "#8C5640"],
} as const satisfies Record<string, ColorPair>;

export const METROPOLIS = {
  road: ["#EDF0F0", "#26433F"],
  block: ["#DAE1DF", "#152B28"],
  roof: ["#FFFFFF", "#3E655D"],
  sideA: ["#A9BAB6", "#0D1F1C"],
  sideB: ["#C6D2CF", "#1C3B36"],
  park: ["#CDE9AE", "#235F43"],
  tree: ["#88C264", "#40905C"],
} as const satisfies Record<string, ColorPair>;
