/*
  Släktdata för slakttrad.

  En rad per person. Fält:
    id          unikt id (används i adressen, t.ex. #/person/n12)
    name        namn som det står i källan
    sex         "m" eller "f"
    born, died  årtal som text: "1911", "ca 1825", "uppgivet 1686"
    place       orter, fri text
    parents     [far, mor] som id. Ordningen spelar roll (far först).
    partner     id för en partner som inte framgår av gemensamma barn
    partnerWord hur partnern beskrivs ("hustru", "sambo")
    private     nutida person: visas utan namn (födelseår får finnas med)
    unknown     platshållare för en förälder som inte är hittad
    collateral  syskon eller sidogren, inte en direkt ana
    caution     osäkra eller motstridiga uppgifter
    tentative   föräldralänkar (id) som är sannolika men inte belagda
    note        fri text som visas på personkortet
    sources     [[titel, länk], ...] till arkivkällor

  Anenummer, generation, sida (Sverige/Norge) och släktskap räknas ut
  automatiskt av app.js.
*/
window.SLAKT = window.SLAKT || {};
window.SLAKT.people = [
  {"id":"n96","name":"Hans Michelsen","sex":"m","note":"Halvors far. Stavas Hans Mikkelsen i Halvors dopnotis.","sources":[["Halvors dop i Asker","https://www.digitalarkivet.no/view/255/pd00000002097343"],["Vigseln i Røyken 1860","https://www.digitalarkivet.no/view/327/pv00000011889084"]]},
  {"id":"n97","name":"Mari Johnsdatter","sex":"f","note":"Halvors mor. Familjen bodde på Yggesæt i Asker vid Halvors dop.","sources":[["Halvors dop i Asker","https://www.digitalarkivet.no/view/255/pd00000002097343"]]},
  {"id":"n98","name":"Ole Eriksen","sex":"m","note":"Elens far. Stavas Ole Erichsen i hennes dopnotis.","sources":[["Elens dop i Røyken","https://www.digitalarkivet.no/view/255/pd00000013357200"],["Vigseln i Røyken 1860","https://www.digitalarkivet.no/view/327/pv00000011889084"]]},
  {"id":"n99","name":"Marthe Erlandsdatter","sex":"f","note":"Elens mor, namngiven i dotterns dopnotis på Fossum.","sources":[["Elens dop i Røyken","https://www.digitalarkivet.no/view/255/pd00000013357200"]]},
  {"id":"ckarsten-sylte","name":"Karsten Johannes Sylte","sex":"m","born":"1922","died":"1971","place":"Ålesund","parents":["n26","n27"],"tentative":["n26","n27"],"collateral":true,"caution":true,"note":"Marius sjömansakt nämner en son Karsten. En Karsten Johannes Sylte i Ålesund finns i dödsregistret. Flera uppgifter pekar på att det är samme Karsten Sylte vars tavla Utan tittel ingår i Voss kommuns konstsamling. Länken mellan källorna är ännu inte slutligt belagd.","sources":[["Marius sjömansakt och barn","https://krigsseilerregisteret.no/sjofolk/690569"],["Dödsregistret","https://www.digitalarkivet.no/view/387/pc00000002060313"],["Tavlan i Voss kommuns konstsamling","https://voss.kunstrom.no/object/100269/Utan_tittel"]]},
  {"id":"root","name":"Simon","sex":"m","parents":["s2","n3"],"private":true,"note":"Trädets utgångspunkt. Nyare generationer visas utan namn."},
  {"id":"s2","name":"Pappa","sex":"m","parents":["s4","s5"],"private":true},
  {"id":"n3","name":"Mamma","sex":"f","parents":["n6","n7"],"private":true},
  {"id":"s4","name":"Farfar","sex":"m","parents":["s8","s9"],"private":true},
  {"id":"s5","name":"Farmor","sex":"f","parents":["s10","s11"],"private":true},
  {"id":"n6","name":"Bjørn Wold","sex":"m","parents":["n14","n15"],"note":"Simons morfar. Född den 8 juli 1949 och avliden den 21 juli 2005, 56 år gammal.","born":"1949","died":"2005","sources":[["Digitalarkivet: norska dödsregistret","https://www.digitalarkivet.no/view/387/pc00000003332208"]]},
  {"id":"coliver-sylthe","name":"Oliver Mathias Sylte","sex":"m","born":"1905","died":"1970","place":"Fræna och Molde","parents":["n52","n53"],"collateral":true,"note":"Marius yngre bror, känd som konstnären Oliver Sylthe. Efter 1945 blev färgträsnittet hans viktigaste uttryck. Biografin Oliver Sylthe: frem fra glemselen (2011) är skriven av Anders Dedekam jr.","sources":[["Dopet i Indre Fræna 1905","https://www.digitalarkivet.no/view/255/pd00000035072908"],["Folkräkningen 1910","https://www.digitalarkivet.no/census/person/pf01036782002128"],["Norsk kunstnerleksikon","https://nkl.snl.no/Oliver_Sylthe"],["Biografin hos Nasjonalbiblioteket","https://urn.nb.no/URN:NBN:no-nb_digibok_2015091148021"]]},
  {"id":"n7","name":"Mormor","sex":"f","parents":["n12","n13"],"private":true,"note":"Kopplingen till Gabriel Wøien är belagd i källorna. Att Mary Ynnej Sylte är hennes mor har mormor själv bekräftat (december 2026)."},
  {"id":"morbror","name":"Morbror","sex":"m","parents":["n6","n7"],"private":true},
  {"id":"kusin1","name":"Kusin","sex":"f","born":"2005","parents":["morbror"],"private":true},
  {"id":"kusin2","name":"Kusin","sex":"m","born":"2016","parents":["morbror"],"private":true},
  {"id":"kusin3","name":"Kusin","sex":"f","born":"2018","parents":["morbror"],"private":true},
  {"id":"halvbror1","name":"Halvbror","sex":"m","born":"2009","parents":["n3"],"private":true},
  {"id":"halvbror2","name":"Halvbror","sex":"m","born":"2004","parents":["s2"],"private":true},
  {"id":"halvbror3","name":"Halvbror","sex":"m","born":"2006","parents":["s2"],"private":true},
  {"id":"halvbror4","name":"Halvbror","sex":"m","born":"2008","parents":["s2"],"private":true},
  {"id":"halvbror5","name":"Halvbror","sex":"m","born":"2016","parents":["s2"],"private":true},
  {"id":"s10","name":"Tage Bertil Rygell","sex":"m","note":"Föräldralänken är belagd i ett kyrkoboksutdrag. Den fullständiga källhänvisningen finns i den privata utgåvan."},
  {"id":"s11","name":"Rut Alfhild Ingeborg Frödén","sex":"f","note":"Föräldralänken är belagd i ett kyrkoboksutdrag. Den fullständiga källhänvisningen finns i den privata utgåvan."},
  {"id":"s72","name":"Okänd","sex":"m","unknown":true},
  {"id":"s73","name":"Okänd","sex":"f","unknown":true},
  {"id":"s610","name":"Okänd","sex":"m","unknown":true},
  {"id":"s2439","name":"Okänd","sex":"f","unknown":true},
  {"id":"n14","name":"Okänd","sex":"m","unknown":true},
  {"id":"n15","name":"Okänd","sex":"f","unknown":true},
  {"id":"n107","name":"Okänd","sex":"f","unknown":true},
  {"id":"s8","name":"Anders Erik Bertil Andersson","sex":"m","born":"1915","died":"2002","place":"Åsle","parents":["s16","s17"],"note":"Hemmansägare; anges också som arrendator. Född på Korsgården."},
  {"id":"s9","name":"Astrid Greta Elisabet Vilhelmsson","sex":"f","born":"1921","died":"2000","place":"Örebro och Stenstorp","parents":["s18","s19"],"note":"Gift Andersson."},
  {"id":"s16","name":"Klas Jon Alfrid Andersson","sex":"m","born":"1874","place":"Korsgården, Åsle","note":"Hemmansägare. Föräldralänken står i sonens anteckning."},
  {"id":"s17","name":"Ellen Olivia Johansdotter","sex":"f","born":"1881","note":"Föräldralänken står i sonens anteckning."},
  {"id":"s18","name":"Karl Alfred Vilhelmsson","sex":"m","born":"1890","died":"1973","place":"Rångedala och Dala","parents":["s36","s37"],"note":"Gift med Alma enligt familjesammanställningen."},
  {"id":"s19","name":"Alma Viktoria Nordlander","sex":"f","born":"1892","died":"1953","place":"Borgunda och Tiarp","parents":["s38","s39"],"note":"Barn till Abel och Amanda enligt familjesammanställningen."},
  {"id":"s36","name":"Johan Wilhelm Persson","sex":"m","born":"1859","died":"1938","place":"Bolum och Toarp","parents":["s72","s73"],"note":"Gift med Emma Christina Fredriksdotter."},
  {"id":"s37","name":"Emma Christina Fredriksdotter","sex":"f","born":"1863","died":"1930","place":"Stora Skattegården, Tiarp","parents":["s74","s75"],"note":"Gift 1887 med Johan Wilhelm Persson."},
  {"id":"s38","name":"Abel Enock Simeon Nordlander","sex":"m","born":"1857","died":"1939","place":"Tiarp och Dimbo","parents":["s76","s77"],"note":"Bror till Oscar. Han och Amanda är Almas föräldrar enligt familjesammanställningen."},
  {"id":"s39","name":"Amanda Elisabet Johansdotter","sex":"f","born":"1862","died":"1919","place":"Åsle","parents":["s78","s79"],"note":"Abels hustru och Almas mor enligt familjesammanställningen."},
  {"id":"s78","name":"Johannes Johansson","sex":"m","place":"Nya Åsled","note":"Anges som Amandas far i familjesammanställningen."},
  {"id":"s79","name":"Johanna Larsdotter","sex":"f","place":"Nya Åsled","note":"Anges som Amandas mor i familjesammanställningen."},
  {"id":"s74","name":"Fredrik Johansson","sex":"m","born":"1824","died":"1920","place":"Stora Skattegården, Tiarp","parents":["s148","s149"],"note":"Hemmansägare. Faderns patronymikon varierar mellan Andersson och Andreasson i sammanställningen."},
  {"id":"s75","name":"Beata Larsdotter","sex":"f","born":"1830","died":"1902","place":"Åsle och Tiarp","parents":["s150","s151"],"note":"Född på Liljegården i Åsle."},
  {"id":"s150","name":"Lars Jacobsson","sex":"m","place":"Liljegården, Åsle","note":"Anges som Beatas far i familjesammanställningen."},
  {"id":"s151","name":"Maria Bengtsdotter","sex":"f","place":"Liljegården, Åsle","note":"Anges som Beatas mor i familjesammanställningen."},
  {"id":"s76","name":"Anders Andersson","sex":"m","born":"1805","died":"1867","place":"Tiarp","parents":["s152","s153"],"note":"Far till Oscar, Frans och Abel enligt familjesammanställningen."},
  {"id":"s77","name":"Maria Maja Jonsdotter","sex":"f","born":"1813","died":"1899","place":"Åsle och Tiarp","parents":["s154","s155"],"note":"Mor till Oscar, Frans och Abel enligt familjesammanställningen."},
  {"id":"s154","name":"Jonas Ericsson","sex":"m","place":"Sörgården, Svarttorp","note":"Anges som Maria Majas far."},
  {"id":"s155","name":"Sara Nilsdotter","sex":"f","place":"Sörgården, Svarttorp","note":"Anges som Maria Majas mor."},
  {"id":"s148","name":"Johannes Andersson","sex":"m","born":"1790","died":"1863","place":"Varv och Tiarp","note":"Anges även med patronymikonet Andreasson i Fredriks anteckning. Identiteten bör kontrolleras mot dopboken."},
  {"id":"s149","name":"Maria Svensdotter","sex":"f","born":"1787","died":"1853","place":"Stora Skattegården, Tiarp","parents":["s298","s299"],"note":"Syster till Kristin Svensdotter. Båda är direkta anor i den här sammanställningen."},
  {"id":"s152","name":"Anders Andersson","sex":"m","born":"1777","died":"1829","place":"Tiarp","parents":["s304","s305"],"note":"Nämndeman, ordningsman och rusthållare enligt sammanställningen."},
  {"id":"s153","name":"Kristin Svensdotter","sex":"f","born":"1785","died":"1847","place":"Tiarp","parents":["s298","s299"],"note":"Syster till Maria Svensdotter. Båda leder till samma föräldrapar."},
  {"id":"s298","name":"Sven Olofsson","sex":"m","born":"1749","died":"1832","place":"Stora Skattegården, Tiarp","parents":["s596","s597"],"note":"Far till både Kristin och Maria Svensdotter. Båda systrarna är anor, så han finns i två släktlinjer."},
  {"id":"s299","name":"Maria Andersdotter","sex":"f","born":"1752","died":"1818","place":"Öja och Tiarp","parents":["s598","s599"],"note":"Mor till både Kristin och Maria Svensdotter. Båda systrarna är anor, så hon finns i två släktlinjer."},
  {"id":"s304","name":"Anders Andersson","sex":"m","born":"1751","died":"1822","place":"Åsle och Varv","parents":["s608","s609"],"note":"Far till Anders Andersson född 1777."},
  {"id":"s305","name":"Annicka Jeansdotter","sex":"f","born":"1749","place":"Åsle","parents":["s610","s611"],"note":"Även Jansdotter. Endast moderns förnamn noterat."},
  {"id":"s611","name":"Maria","sex":"f","place":"Åsle","note":"Anges endast med förnamn som Annickas mor."},
  {"id":"s596","name":"Olof Larsson","sex":"m","born":"1719","place":"Tiarp","note":"Far till Sven Olofsson."},
  {"id":"s597","name":"Maria Maja Svensdotter","sex":"f","note":"Mor till Sven Olofsson; årtal saknas."},
  {"id":"s598","name":"Anders Jönsson","sex":"m","born":"1720","died":"1784","note":"Far till Maria Andersdotter."},
  {"id":"s599","name":"Kerstin Andersdotter","sex":"f","note":"Mor till Maria Andersdotter; årtal saknas."},
  {"id":"s608","name":"Anders Nilsson","sex":"m","born":"1703","died":"1776","place":"Åsle och Tiarp","note":"Gift med Ingeborg Andersdotter."},
  {"id":"s609","name":"Ingeborg Andersdotter","sex":"f","born":"1716","died":"1788","place":"Åsle","parents":["s1218","s1219"],"note":"Dödsdatum 2 oktober 1788 är noterat även för hennes far i sammanställningen."},
  {"id":"s1218","name":"Anders Andersson","sex":"m","born":"uppgivet 1686","place":"Åsle","parents":["s2436","s2437"],"caution":true,"note":"Sammanställningens dödsdatum 2 oktober 1788 sammanfaller med dotterns. Vi återger inte en livslängd på 102 år som belagd."},
  {"id":"s1219","name":"Brita Bengtsdotter","sex":"f","born":"1693","died":"1731","place":"Åsle","parents":["s2438","s2439"],"note":"Anges som Ingeborgs mor."},
  {"id":"s2436","name":"Anders Andersson","sex":"m","born":"uppgivet 1654","caution":true,"note":"Födelseår och föräldralänk är ännu inte kontrollerade."},
  {"id":"s2437","name":"Ingrid Andersson","sex":"f","born":"uppgivet 1658","caution":true,"note":"Två alternativa dödsår anges, 1696 och 1744. Inget har valts här."},
  {"id":"s2438","name":"Bengt Jonsson","sex":"m","born":"uppgivet 1660","partner":"cin","caution":true,"note":"Två alternativa dödsår anges, 1705 och 1733. Uppgifterna behöver kontrolleras mot originalkällorna."},
  {"id":"n12","name":"Gabriel Wøien","sex":"m","born":"1911","died":"1975","place":"Røyken och Oslo","parents":["n24","n25"],"note":"Född 6 mars 1911 och son till Edvard och Hilda. I folkräkningen 1920 står han som Gabriel Fossum på Vøien.","sources":[["Dopboken","https://www.digitalarkivet.no/view/255/pd00000018295810"],["Folkräkningen 1920","https://www.digitalarkivet.no/census/person/pf01073790004354"],["Dödsregistret","https://www.digitalarkivet.no/view/387/pc00000002383240"]]},
  {"id":"n13","name":"Mary Ynnej Sylte","sex":"f","born":"1915","died":"1992","place":"Ålesund och Oslo","parents":["n26","n27"],"note":"Gabriels hustru. Föräldrarna Marius och Jenny står i dopboken i Ålesund.","sources":[["Dopboken","https://www.digitalarkivet.no/view/255/pd00000013618097"],["Dödsregistret","https://www.digitalarkivet.no/view/387/pc00000002587250"]]},
  {"id":"n24","name":"Edvard Halvorsen Fossum","sex":"m","born":"1875","place":"Røyken","parents":["n48","n49"],"note":"Gabriels far. Son till Halvor Hansen och Elen Olsdatter. Han och Hilda vigdes 29 september 1901.","sources":[["Vigselboken","https://www.digitalarkivet.no/view/327/pv00000010727871"],["Edvards dopnotis","https://www.digitalarkivet.no/view/255/pd00000026456299"]]},
  {"id":"n25","name":"Hilda Marie Nilsen","sex":"f","born":"1882","place":"Kongsberg","parents":["n50","n51"],"note":"Gabriels mor. Hennes far står som Karl Nilssen i vigselboken. Dopboken anger Lorentse Gustava Andersen som mor.","sources":[["Vigselboken","https://www.digitalarkivet.no/view/327/pv00000010727871"],["Hildas dopnotis","https://www.digitalarkivet.no/view/255/pd00000023994871"]]},
  {"id":"n26","name":"Marius Mathiassen Sylte","sex":"m","born":"1890","died":"1949","place":"Aukra och Ålesund","parents":["n52","n53"],"note":"Marys far, maskinist. Vigdes med Jenny 1913. Mönstrade på Fernmoor i Colombia den 12 mars 1942; senare tjänst på Ora och Beau. Tilldelades norska Krigsmedaljen postumt 1983.","sources":[["Vigselboken","https://www.digitalarkivet.no/view/327/pv00000007250635"],["Dopboken","https://www.digitalarkivet.no/view/255/pd00000042814493"],["Utreseprotokoll 1937","https://www.digitalarkivet.no/view/557/pe00000001344159"],["Krigsseilerregisteret","https://krigsseilerregisteret.no/sjofolk/690569"]]},
  {"id":"n27","name":"Jenny Andrea Salthammer","sex":"f","born":"1892","place":"Kabelvåg och Ålesund","parents":["n54","n55"],"note":"Marys mor. Jennys efternamn varierar i avskrifterna; Salthammer står i Marys dopnotis.","sources":[["Marys dopnotis","https://www.digitalarkivet.no/view/255/pd00000013618097"],["Vigselboken","https://www.digitalarkivet.no/view/327/pv00000007250635"]]},
  {"id":"n48","name":"Halvor Hansen","sex":"m","born":"1825","place":"Yggeseteje i Asker och Fossum","note":"Edvards far. Född 5 juni 1825. Vid vigseln med Elen i Røyken 1860 benämns han husmansson.","sources":[["Halvors dop i Asker","https://www.digitalarkivet.no/view/255/pd00000002097343"],["Vigseln i Røyken 1860","https://www.digitalarkivet.no/view/327/pv00000011889084"],["Edvards dopnotis","https://www.digitalarkivet.no/view/255/pd00000026456299"]],"parents":["n96","n97"]},
  {"id":"n49","name":"Elen Marie Olsdatter","sex":"f","born":"1841","place":"Fossum","note":"Edvards mor. Två dopnotiser ger 23 november 1841 som födelsedag; folkräkningen 1910 anger 1839. Prästen kallade Elen gårdsmansdotter vid vigseln 1860.","sources":[["Elens dop i Røyken","https://www.digitalarkivet.no/view/255/pd00000013357200"],["Vigseln i Røyken 1860","https://www.digitalarkivet.no/view/327/pv00000011889084"],["Edvards dopnotis","https://www.digitalarkivet.no/view/255/pd00000026456299"]],"parents":["n98","n99"]},
  {"id":"n50","name":"Carl Nilsen","sex":"m","born":"1853","parents":["n100","n101"],"note":"Även Karl Nilssen. Född 19 januari 1853. Vigdes med Lorentse 1876. Föräldrarna var Nils Anderssen och Karen Olsdatter.","sources":[["Carls dopnotis","https://www.digitalarkivet.no/view/255/pd00000034045549"],["Vigseln 1876","https://www.digitalarkivet.no/view/327/pv00000000107778"],["Hildas dopnotis","https://www.digitalarkivet.no/view/255/pd00000023994871"]]},
  {"id":"n51","name":"Lorentse Gustava Andersen","sex":"f","parents":["n102","n103"],"note":"Även Lorentze Gustavsdatter. Föräldrarna var Anders Pedersen och Stine Andersdatter.","sources":[["Hildas dopnotis","https://www.digitalarkivet.no/view/255/pd00000023994871"],["Vigseln 1876","https://www.digitalarkivet.no/view/327/pv00000000107778"],["Lorentses dopnotis","https://www.digitalarkivet.no/view/255/pd00000002119435"]]},
  {"id":"n52","name":"Ole Matias Madsen","sex":"m","born":"1861","place":"Aukra och Bolsø","parents":["n104","n105"],"note":"Marius far. Född 18 mars 1861. Gift med Anne den 7 juli 1889. Flyttade från Aukra till Bolsø 1893. Föräldrarna Mads och Karen anges vid konfirmationen.","sources":[["Marius dopnotis","https://www.digitalarkivet.no/view/255/pd00000042814493"],["Vigseln 1889 (kyrkboksbild)","https://media.digitalarkivet.no/view/3816/273"],["Utflyttningen 1893","https://www.digitalarkivet.no/view/291/pu00000000106214"],["Konfirmationen","https://www.digitalarkivet.no/view/279/pk00000002266330"]]},
  {"id":"n53","name":"Anne Arnesdatter","sex":"f","born":"1861","place":"Aukra och Bolsø","parents":["n106","n107"],"note":"Marius mor. Stavas också Anna. Född 3 november 1861. Gift med Ole den 7 juli 1889; flyttade från Aukra till Bolsø 1893. Fadern Arne Olsen står i vigselnotisen.","sources":[["Marius dopnotis","https://www.digitalarkivet.no/view/255/pd00000042814493"],["Vigseln 1889 (kyrkboksbild)","https://media.digitalarkivet.no/view/3816/273"],["Utflyttningen 1893","https://www.digitalarkivet.no/view/291/pu00000000106215"]]},
  {"id":"n104","name":"Mads Madsen","sex":"m","note":"Anges i Oles vigselnotis.","sources":[["Vigseln 1889 (kyrkboksbild)","https://media.digitalarkivet.no/view/3816/273"]]},
  {"id":"n105","name":"Karen Andersdatter","sex":"f","note":"Namnges i Oles konfirmationsnotis vid Eidskrem.","sources":[["Oles konfirmation","https://www.digitalarkivet.no/view/279/pk00000002266330"]]},
  {"id":"n106","name":"Arne Olsen","sex":"m","note":"Anges i Annes vigselnotis.","sources":[["Vigseln 1889 (kyrkboksbild)","https://media.digitalarkivet.no/view/3816/273"]]},
  {"id":"n54","name":"Johan Salthammer","sex":"m","note":"Fullständigt förnamn i Jennys födelsenotis.","sources":[["Jennys födelsenotis","https://www.digitalarkivet.no/view/255/pd00000028920796"]]},
  {"id":"n55","name":"Elise Salthammer","sex":"f","note":"Namnges i Jennys födelsenotis.","sources":[["Jennys födelsenotis","https://www.digitalarkivet.no/view/255/pd00000028920796"]]},
  {"id":"n100","name":"Nils Anderssen","sex":"m","note":"Även Nils Andersen. Anges i sonens dop- och vigselnotis.","sources":[["Carls dopnotis","https://www.digitalarkivet.no/view/255/pd00000034045549"],["Vigseln 1876","https://www.digitalarkivet.no/view/327/pv00000000107778"]]},
  {"id":"n101","name":"Karen Olsdatter","sex":"f","note":"Namnges i Carls dopnotis.","sources":[["Carls dopnotis","https://www.digitalarkivet.no/view/255/pd00000034045549"]]},
  {"id":"n102","name":"Anders Pedersen","sex":"m","note":"Anges i dotterns vigselnotis.","sources":[["Vigseln 1876","https://www.digitalarkivet.no/view/327/pv00000000107778"]]},
  {"id":"n103","name":"Stine Andersdatter","sex":"f","note":"Anges i dotterns dopnotis.","sources":[["Lorentses dopnotis","https://www.digitalarkivet.no/view/255/pd00000002119435"]]},
  {"id":"cester","name":"Ester Sylvia Ingeborg Blomstrand","sex":"f","born":"1913","died":"2005","place":"Dala och Falköping","parents":["s18","s19"],"collateral":true,"note":"Född Vilhelmsson. Syster till Astrid."},
  {"id":"cfransw","name":"Frans Oskar Wilhelmsson","sex":"m","born":"1888","died":"1921","place":"Rångedala och Tiarp","parents":["s36","s37"],"collateral":true,"note":"Bror till Karl Alfred."},
  {"id":"cabel0","name":"Frans Oskar Nordlander","sex":"m","born":"1886","died":"1965","place":"Åsle och Götene","parents":["s38","s39"],"collateral":true},
  {"id":"cabel1","name":"Svante Simeon Nordlander","sex":"m","born":"1889","died":"1967","place":"Borgunda och Dimbo","parents":["s38","s39"],"collateral":true},
  {"id":"cabel2","name":"Ester Serafia Johansson","sex":"f","born":"1896","died":"1977","place":"Borgunda och Klippan","parents":["s38","s39"],"collateral":true},
  {"id":"cabel3","name":"Erik Valfrid Nordlander","sex":"m","born":"1902","died":"1952","place":"Åsle och Fröjered","parents":["s38","s39"],"collateral":true},
  {"id":"cfred0","name":"Johanna Mathilda Persson","sex":"f","born":"1852","died":"1934","place":"Tiarp och Bolum","parents":["s74","s75"],"collateral":true},
  {"id":"cfred1","name":"Augusta Josephina Persson","sex":"f","born":"1855","died":"1926","place":"Tiarp och Bolum","parents":["s74","s75"],"collateral":true},
  {"id":"cfred2","name":"Joseph Lorens Fredriksson","sex":"m","born":"1857","died":"1932","place":"Tiarp och Falköping","parents":["s74","s75"],"collateral":true},
  {"id":"cfred3","name":"August Wilhelm Fredriksson","sex":"m","born":"1860","died":"1930","place":"Tiarp och Mularp","parents":["s74","s75"],"collateral":true},
  {"id":"cfred4","name":"Matilda Fredriksdotter","sex":"f","born":"1862","place":"Åsle","parents":["s74","s75"],"collateral":true},
  {"id":"cfred5","name":"Johan Viktor Fredriksson","sex":"m","born":"1866","died":"1935","place":"Tiarp","parents":["s74","s75"],"collateral":true},
  {"id":"cfred6","name":"Frans Emil Fredriksson","sex":"m","born":"1869","died":"1954","place":"Åsle och Tiarp","parents":["s74","s75"],"collateral":true},
  {"id":"canders18050","name":"Gustava Cajsa Andersdotter","sex":"f","born":"1836","died":"1877","place":"Åsle och Tiarp","parents":["s76","s77"],"collateral":true},
  {"id":"canders18051","name":"Johan August Andersson","sex":"m","born":"1840","died":"1922","place":"Tiarp","parents":["s76","s77"],"collateral":true},
  {"id":"canders18052","name":"Anders Ephraim Andersson","sex":"m","born":"1843","died":"1915","place":"Tiarp","parents":["s76","s77"],"collateral":true},
  {"id":"coscar","name":"Oscar Nicolaus Sigfrid Nordlander","sex":"m","born":"1846","died":"1924","place":"Tiarp och Skeda","parents":["s76","s77"],"partner":"casta","collateral":true,"note":"Bror till Abel enligt familjesammanställningen. Porträttgalleriet anger samma födelsedatum och plats. Oscar prästvigdes 1878 och blev kyrkoherde i Skeda 1892. Dödsannonsen 1924 namnger hustru Asta och dotter Elly.","sources":[["Svenskt porträttgalleri","https://runeberg.org/spg/10-2/0013.html"],["Dödsannons i Svenska Dagbladet","https://tidningar.kb.se/4ngkbjfg2xkf05n/part/1/page/2?q=%22sigfrid%20nordlander%22"]]},
  {"id":"casta","name":"Asta Nordlander","sex":"f","partner":"coscar","partnerWord":"hustru","collateral":true,"note":"Namnges i Oscars dödsannons i Svenska Dagbladet den 12 mars 1924.","sources":[["Dödsannons i Svenska Dagbladet","https://tidningar.kb.se/4ngkbjfg2xkf05n/part/1/page/2?q=%22sigfrid%20nordlander%22"]]},
  {"id":"cfransa","name":"Frans Adolf Fredric Norlander","sex":"m","born":"1854","place":"Tiarp","parents":["s76","s77"],"collateral":true,"note":"Bror till Oscar och Abel enligt familjesammanställningen. Här stavas efternamnet utan d."},
  {"id":"celly","name":"Elly Nordlander","sex":"f","parents":["coscar"],"collateral":true,"note":"Namnges som dotter i Oscars dödsannons. Ingen senare koppling till Vikingstad har kunnat beläggas.","sources":[["Dödsannons i Svenska Dagbladet","https://tidningar.kb.se/4ngkbjfg2xkf05n/part/1/page/2?q=%22sigfrid%20nordlander%22"]]},
  {"id":"cjoh0","name":"Maja Lisa","sex":"f","born":"1811","died":"1812","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh1","name":"Maja Lisa Johansdotter","sex":"f","born":"1812","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh2","name":"Andreas","sex":"m","born":"1813","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh3","name":"Sven Johansson","sex":"m","born":"1817","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh4","name":"Johannes Johansson","sex":"m","born":"1819","died":"1893","place":"Tiarp och Bolum","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh5","name":"Cajsa","sex":"f","born":"1822","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cjoh6","name":"Johanna","sex":"f","born":"1826","place":"Tiarp","parents":["s148","s149"],"collateral":true},
  {"id":"cstommen0","name":"Maria Andersdotter","sex":"f","born":"1804","died":"1804","place":"Tiarp","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen1","name":"Maria","sex":"f","born":"1808","died":"1809","place":"Tiarp","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen2","name":"Johannes Andersson","sex":"m","born":"1811","died":"1904","place":"Tiarp","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen3","name":"Johanna Andersdotter","sex":"f","born":"1814","died":"1891","place":"Tiarp och Stenstorp","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen4","name":"Sven Andersson","sex":"m","born":"1817","died":"1901","place":"Tiarp","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen5","name":"Maria Lena Olofsson","sex":"f","born":"1820","died":"1903","place":"Tiarp och Dala","parents":["s152","s153"],"collateral":true},
  {"id":"cstommen6","name":"Olof Andersson","sex":"m","born":"1826","died":"1908","place":"Tiarp","parents":["s152","s153"],"collateral":true},
  {"id":"colofs","name":"Olof Svensson","sex":"m","born":"1789","died":"1860","place":"Tiarp och Dala","parents":["s298","s299"],"collateral":true,"note":"Bror till Kristin och Maria."},
  {"id":"cvarv0","name":"Jonas Andersson","sex":"m","born":"1780","place":"Tiarp","parents":["s304","s305"],"collateral":true},
  {"id":"cvarv1","name":"Kristina Andersdotter","sex":"f","born":"1787","place":"Tiarp","parents":["s304","s305"],"collateral":true},
  {"id":"cjons","name":"Jöns Jönsson","sex":"m","born":"1748","died":"1797","parents":["s598","s599"],"collateral":true},
  {"id":"cnilsson0","name":"Anders Andersson","sex":"m","born":"1740","died":"1740","place":"Tiarp och Åsle","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson1","name":"Bengt Andersson","sex":"m","born":"1741","died":"1741","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson2","name":"Jonas Andersson","sex":"m","born":"1742","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson3","name":"Maria Andersdotter","sex":"f","born":"1744","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson4","name":"Jöns Andersson","sex":"m","born":"1747","died":"1747","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson5","name":"Ingeborg Andersdotter","sex":"f","born":"1749","died":"1802","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson6","name":"Ingrid Andersdotter","sex":"f","born":"1753","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson7","name":"Bengt Andersson","sex":"m","born":"1755","died":"1822","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"cnilsson8","name":"Britta Andersdotter","sex":"f","born":"1757","died":"1827","place":"Tiarp","parents":["s608","s609"],"collateral":true},
  {"id":"casle0","name":"Maria Andersdotter","sex":"f","born":"1715","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"casle1","name":"Måns Andersson","sex":"m","born":"1718","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"casle2","name":"Karin Andersdotter","sex":"f","born":"1720","died":"1723","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"casle3","name":"Anders Andersson","sex":"m","born":"1724","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"casle4","name":"Kierstin Andersdotter","sex":"f","born":"1727","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"casle5","name":"Ingrid Andersdotter","sex":"f","born":"1730","place":"Åsle","parents":["s1218","s1219"],"collateral":true},
  {"id":"cin","name":"Ingeborg","sex":"f","born":"1650","died":"1721","place":"Åsle och Skaraborg","partner":"s2438","partnerWord":"sambo","collateral":true,"caution":true,"note":"Sambo med Bengt enligt sammanställningen. Inte belagd som Britas mor."}
];

/*
  Berättelser på startsidan. "people" är id:n som får en knapp till personkortet.
*/
window.SLAKT.stories = [
  {"place":"Ålesund · Voss","title":"Karsten Sylte och tavlan utan titel","text":"Voss kommun har en tavla av Karsten Sylte. Marius sjömansakt nämner en son Karsten, och dödsregistret ger en möjlig träff i Ålesund. Det gör konstnärsspåret starkt, men ännu inte helt belagt.","people":["ckarsten-sylte","n26"],"links":[["Se tavlan i Voss konstsamling","https://voss.kunstrom.no/object/100269/Utan_tittel"],["Krigsseilerregisteret","https://krigsseilerregisteret.no/sjofolk/690569"]]},
  {"place":"Fræna · Molde","title":"Från Sylteverpen till färgträsnitt","text":"Folkräkningen 1910 visar Oliver på Sylteverpen i Fræna i samma hushåll som storebror Marius. Som konstnär skrev han sig Oliver Sylthe. Efter 1945 blev färgträsnittet hans viktigaste uttryck.","people":["coliver-sylthe","n26"],"links":[["Folkräkningen 1910","https://www.digitalarkivet.no/census/person/pf01036782002128"],["Norsk kunstnerleksikon","https://nkl.snl.no/Oliver_Sylthe"]]},
  {"place":"Røyken · Asker","title":"Husmanssonen och gårdsmansdottern","text":"När Halvor Hansen och Elen Marie Olsdatter gifte sig 1860 skrev prästen in honom som husmansson och henne som gårdsmansdotter. I folkräkningen 1891 finns de på Fossum, tillsammans med sonen Edvart.","people":["n48","n49"],"links":[["Vigselboken 1860","https://www.digitalarkivet.no/view/327/pv00000011889084"],["Folkräkningen 1891","https://www.digitalarkivet.no/census/person/pf01052793001001"]]},
  {
    place: "Røyken · Røros",
    title: "Från Fossum till Wøien",
    text: "1920 skrevs Gabriel som Fossum på gården Vøien. Som vuxen bar han namnet Wøien. Røyken historielag berättar hur han hjälpte samlingshuset i Bødalen att få tag på bord och stolar från fabriken där han arbetade på Røros.",
    people: ["n12"],
    links: [["Läs Røyken historielags berättelse", "https://irp.cdn-website.com/f867567a/files/uploaded/BMnr43.pdf#page=22"]]
  },
  {
    place: "Ålesund · 1937",
    title: "Colombia som resmål",
    text: "Utreseprotokollet anger Colombia 1937. Krigsseilerregisteret visar att Marius Mathiassen Sylte mönstrade på Fernmoor i Colombia den 12 mars 1942 och av i San Francisco den 1 april. Han tilldelades norska Krigsmedaljen postumt 1983. Källorna visar inte när han först kom fram eller var han bodde under hela perioden.",
    people: ["n26"],
    links: [["Utreseprotokollet 1937", "https://www.digitalarkivet.no/view/557/pe00000001344159"], ["Krigsseilerregisteret", "https://krigsseilerregisteret.no/sjofolk/690569"]]
  },
  {
    place: "Tiarp · Skeda",
    title: "En präst från Falbygden",
    text: "Oscar Nicolaus Sigfrid Nordlander föddes i Tiarp. Svenskt porträttgalleri berättar att han prästvigdes 1878 och blev kyrkoherde i Skeda 1892. Släktmaterialet har både Nordlander och Norlander, men stavningen visar inte i sig något senare släktskap. Dödsannonsen 1924 namnger hans hustru Asta och dotter Elly.",
    people: ["coscar", "s38"],
    links: [["Svenskt porträttgalleri", "https://runeberg.org/spg/10-2/0013.html"]]
  }
];
