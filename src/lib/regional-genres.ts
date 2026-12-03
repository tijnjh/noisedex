const places = `
  afghan, african, african-american, afrikaans, alabama, alaska, albanian, alberta, algerian,
  alpine, american, amharic, andalusian, angolan, antilliaanse, appalachian, appenzeller, arab,
  arabic, argentine, arizona, arkansas, armenian, asian american, assamese, assyrian, atl,
  atlanta, atlantic canada, aussie, austin, australian, australian indigenous, austrian, azeri,
  bahamian, bahraini, bajan, balkan, baltic, baltimore, balochi, bangla, bangladeshi, banjara,
  barbadian, basque, baton rouge, bay area, bayerischer, bc, belarusian, belfast, belgian,
  belizean, bengali, beninese, berlin, bhojpuri, bhutanese, birmingham, bisaya, bodo, bolivian,
  bosnian, boston, botswana, brazilian, breton, brisbane, bristol, british, brockton, bronx,
  brooklyn, bruneian, buffalo, buffalo ny, bulgarian, burkinabe, burmese, burundian,
  cali, california, cambodian, cameroonian, canadian, canadian indigenous, cantonese,
  cape breton, cape verdean, caribbean, cascadian, catalan, caucasian, central american,
  central asian, chadian, chakma, chamorro, chechen, chhattisgarhi, chicago, chicano, chilean,
  chinese, cincinnati, circassian, cleveland, cologne, colombian, colorado, columbus,
  congolese, connecticut, cook islands, cornish, corsican, costa rican, croatian, cuban,
  cypriot, czech, czsk, dallas, danish, dansk, dc, denver, desi, detroit, dfw, dmv, dogri,
  dominican, dunedin, dutch, east african, ecuadorian, edinburgh, egyptian, emirati, english,
  eritrean, estonian, ethiopian, euskal, faroese, fijian, filipino, finnish, flemish, flint,
  florida, french, frisian, gabonese, gaddiyali, galician, gambian, garhwali, garo, georgia,
  georgian, german, ghanaian, greek, greenlandic, grenada, guadeloupe, guatemalan, guinean,
  gujarati, gulf, guyanese, haitian, hamburg, harlem, haryanvi, hausa, hawaiian, hazaragi,
  hebrew, himachali, himalayan, hindi, hmong, hokkien, honduran, hong kong, houston,
  hungarian, icelandic, idaho, igbo, ilocano, indian, indiana, indonesian, inuit, iowa,
  iranian, iraqi, irish, irish gaelic, israeli, italian, ivorian, jamaican, japanese,
  javanese, jordanian, kamba, kannada, kansas, kansas city, karadeniz, karbi, karelian,
  karntner, kashmiri, kazakh, kentucky, kenyan, khandeshi, khasi, khmer, khortha, kikuyu,
  kinnauri, kiwi, kokborok, kolsche, konkani, korean, kosovan, kumaoni, kurdish, kuwaiti,
  kyrgyz, la, ladakhi, lancashire, lao, lapland, latvian, lebanese, liberian, libyan,
  lion city, lithuanian, liverpool, london, long island, louisiana, luxembourgian, macau,
  macedonian, magyar, maine, mainland chinese, malagasy, malawian, malay, malayalam,
  malaysian, maldivian, malian, maltese, maluku, manchester, manila, manipuri, manitoba,
  maori, marathi, marwadi, maryland, mauritian, mazandarani, melanesian, melbourne, memphis,
  mewati, mexican, miami, michigan, middle east, milwaukee, minneapolis, minnesota, mising,
  mississippi, missouri, mizo, moldovan, mongolian, montana, montenegrin, montreal, moravian,
  moroccan, mozambican, myanmar, nagpuri, naija, namibian, nashville, native american,
  nederlandse, neapolitan, nepali, new england, new jersey, new mexico, new orleans,
  new york, new zealand, nicaraguan, nigerian, nl, nordic, nordnorsk, norrlandsk,
  north carolina, north dakota, north moroccan, northeast indian, northern irish,
  northumbrian, norwegian, nottingham, nyc, nz, oakland, oc, oceania, odia, ohio, okinawan,
  oklahoma, omani, oregon, orkney and shetland, oromo, ottawa, oulu, pacific islands,
  pahadi, pakistani, palestinian, panamanian, papua new guinean, paraguayan, pashto,
  pennsylvania, persian, perth, peruvian, philly, pinoy, pittsburgh, png, polish, polynesian,
  pontian, portland, portuguese, puerto rican, punjabi, purulia, qatari, quebec, rajasthani,
  reunion, rhode island, romanian, rongmei, russian, rusyn, rva, rwandan, sacramento,
  salvadoran, sambalpuri, samoan, san antonio, san diego, san francisco, santali, saraiki,
  sardinian, saudi, saxony, scandinavian, schweizer, scottish, scottish gaelic, scouse,
  seattle, senegalese, sepedi, serbian, sesotho, seychelles, siberian, sichuanese,
  sierra leonean, sindhi, singaporean, sinhala, sirmauri, slc, slovak, slovenian, socal,
  solomon islands, somali, sorani, south african, south asian, south carolina,
  south dakota, south sudanese, southeast asian, soviet, spanish, sri lankan, st louis,
  sudanese, suomi, surinamese, swahili, swazi, swedish, swiss, syrian, tagalog, taiwan,
  taiwanese, tajik, tamaulipas, tamil, tanzanian, tatar, telugu, tennessee, texas, thai,
  tibetan, tigrigna, togolese, tongan, toronto, trinidadian, tunisian, turkce, turkish,
  turkmen, tuvan, uae, ugandan, uk, ukrainian, umea, upstate ny, urdu, uruguayan, us, utah,
  uyghur, uzbek, vancouver, varmland, venda, venezuelan, viet, vietnamese, vincy, virgin islands,
  virginia, vlaamse, wakhi, welsh, west african, west australian, west bengali, west virginia,
  west-vlaamse, western ny, western saharan, winnipeg, wisconsin, xhosa, xitsonga, yakut,
  yemeni, yiddish, yoruba, yorkshire, yugoslav, zambian, zim, zimbabwean, zomi, zulu,
  adelaide, adivasi, ainu, bohemian, garifuna, goa, karen, kasi, lowlands, mainland se asia, malang, mande, medway, norman ok, queens, ua
`
  .split(",")
  .map((place) => place.trim())
  .filter(Boolean);

const longestPlaceWords = Math.max(...places.map((place) => place.split(" ").length));
const placeSet = new Set(places);

// the genre name with every place word taken out, or nothing when there were none
function withoutPlaces(name: string) {
  const words = name.split(" ");
  const kept: string[] = [];
  let removed = false;

  for (let i = 0; i < words.length;) {
    // longest match first, so "south african" wins over a lone "south"
    let size = Math.min(longestPlaceWords, words.length - i);
    while (size > 0 && !placeSet.has(words.slice(i, i + size).join(" "))) size--;

    if (size) {
      removed = true;
      i += size;
    } else {
      kept.push(words[i]);
      i++;
    }
  }

  return removed ? kept.join(" ") : undefined;
}

const parentCache = new WeakMap<readonly { genreName: string }[], Map<string, string>>();

// maps every regional genre name to the genre it's a local flavour of,
// only when that genre actually exists so nothing ends up hidden under a missing parent
export function regionalParents(genres: readonly { genreName: string }[]) {
  const cached = parentCache.get(genres);
  if (cached) return cached;

  const names = new Set(genres.map((genre) => genre.genreName));
  const parents = new Map<string, string>();

  for (const name of names) {
    const parent = withoutPlaces(name);
    if (parent && parent !== name && names.has(parent)) parents.set(name, parent);
  }

  parentCache.set(genres, parents);
  return parents;
}
