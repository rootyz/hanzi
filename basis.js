// Handverlesene deutsche Schlüsselwörter für den Einstieg. Varianten mit | trennen.
const raw = `
明 ming2 hell
林 lin2 Wäldchen
森 sen1 dichter Wald
好 hao3 gut|hao4 gernhaben
你 ni3 du
我 wo3 ich
他 ta1 er
她 ta1 sie
它 ta1 es
们 men5 Mehrzahl
您 nin2 Sie
一 yi1 eins
二 er4 zwei
三 san1 drei
四 si4 vier
五 wu3 fünf
六 liu4 sechs
七 qi1 sieben
八 ba1 acht
九 jiu3 neun
十 shi2 zehn
百 bai3 hundert
千 qian1 tausend
万 wan4 zehntausend
零 ling2 null
人 ren2 Mensch
从 cong2 folgen
众 zhong4 Menschenmenge
大 da4 groß
小 xiao3 klein
中 zhong1 Mitte|zhong4 treffen
上 shang4 oben
下 xia4 unten
天 tian1 Himmel
地 di4 Erde|de5 Adverbialpartikel
日 ri4 Sonne
月 yue4 Mond
星 xing1 Stern
光 guang1 Licht
火 huo3 Feuer
水 shui3 Wasser
山 shan1 Berg
木 mu4 Baum
田 tian2 Feld
土 tu3 Erde
金 jin1 Gold
石 shi2 Stein
雨 yu3 Regen
雪 xue3 Schnee
风 feng1 Wind
口 kou3 Mund
目 mu4 Auge
耳 er3 Ohr
手 shou3 Hand
心 xin1 Herz
力 li4 Kraft
足 zu2 Fuß
白 bai2 weiß
黑 hei1 schwarz
红 hong2 rot
绿 lü4 grün
蓝 lan2 blau
马 ma3 Pferd
牛 niu2 Rind
羊 yang2 Schaf
鱼 yu2 Fisch
鸟 niao3 Vogel
猫 mao1 Katze
狗 gou3 Hund
女 nü3 Frau
男 nan2 Mann
子 zi3 Kind|zi5 Endsilbe
儿 er2 Kind
父 fu4 Vater
母 mu3 Mutter
爸 ba4 Papa|ba5 Papa
妈 ma1 Mama|ma5 Mama
哥 ge1 älterer Bruder
姐 jie3 ältere Schwester
弟 di4 jüngerer Bruder
妹 mei4 jüngere Schwester
家 jia1 Zuhause
国 guo2 Land
汉 han4 Han-chinesisch
语 yu3 Sprache
文 wen2 Schrift
字 zi4 Schriftzeichen
书 shu1 Buch
学 xue2 lernen
校 xiao4 Schule|jiao4 abgleichen
生 sheng1 Leben
习 xi2 üben
习惯 xi2,guan4 Gewohnheit
老 lao3 alt
师 shi1 Lehrmeister
朋 peng2 Freund
友 you3 Freund
爱 ai4 lieben
想 xiang3 denken
看 kan4 schauen|kan1 bewachen
听 ting1 zuhören
读 du2 lesen
写 xie3 schreiben
说 shuo1 sprechen
话 hua4 Worte
问 wen4 fragen
吃 chi1 essen
喝 he1 trinken
茶 cha2 Tee
饭 fan4 Mahlzeit
米 mi3 Reis
菜 cai4 Gemüse
面 mian4 Nudeln
肉 rou4 Fleisch
果 guo3 Frucht
苹 ping2 Bestandteil von Apfel
咖 ka1 Bestandteil von Kaffee
啡 fei1 Bestandteil von Kaffee
来 lai2 kommen
去 qu4 gehen
走 zou3 zu Fuß gehen
跑 pao3 rennen
飞 fei1 fliegen
开 kai1 öffnen
门 men2 Tür
车 che1 Fahrzeug
站 zhan4 Haltestelle
路 lu4 Weg
街 jie1 Straße
铁 tie3 Eisen
票 piao4 Fahrkarte
北 bei3 Norden
南 nan2 Süden
东 dong1 Osten
西 xi1 Westen
京 jing1 Hauptstadt
海 hai3 Meer
旅 lü3 reisen
游 you2 umherreisen
酒 jiu3 Alkohol
店 dian4 Laden
机 ji1 Maschine
场 chang3 Platz
电 dian4 Elektrizität
影 ying3 Schatten
银 yin2 Silber
行 xing2 gehen|hang2 Reihe, Branche
重 zhong4 schwer|chong2 erneut
庆 qing4 feiern
长 chang2 lang|zhang3 wachsen
乐 le4 Freude|yue4 Musik
音 yin1 Klang
觉 jue2 empfinden|jiao4 Schlaf
睡 shui4 schlafen
的 de5 Besitzpartikel
吗 ma5 Fragepartikel
是 shi4 sein
不 bu4 Verneinung
有 you3 haben
在 zai4 sich befinden
了 le5 Aspektpartikel|liao3 beenden
和 he2 und
也 ye3 auch
很 hen3 sehr
都 dou1 alle|du1 Hauptstadt
这 zhe4 dies
那 na4 das dort
哪 na3 welcher
谁 shei2 wer|shui2 wer
多 duo1 viel
少 shao3 wenig|shao4 jung
钱 qian2 Geld
要 yao4 wollen
请 qing3 bitten
谢 xie4 danken|xie5 danken
再 zai4 wieder
见 jian4 sehen
会 hui4 können
回 hui2 zurückkehren
时 shi2 Zeit
间 jian1 Zwischenraum
今 jin1 heute
年 nian2 Jahr
早 zao3 früh
晚 wan3 spät
点 dian3 Punkt
分 fen1 teilen
水杯 shui3,bei1 Trinkbecher
杯 bei1 Becher
个 ge4 Stück
买 mai3 kaufen
卖 mai4 verkaufen
休 xiu1 ausruhen
休息 xiu1,xi5 sich ausruhen
息 xi1 Atem|xi5 Atem
安 an1 friedlich
全 quan2 vollständig
安全 an1,quan2 Sicherheit
们 men5 Mehrzahl
学生 xue2,sheng1 Schüler
学校 xue2,xiao4 Schule
学习 xue2,xi2 lernen
中国 zhong1,guo2 China
中文 zhong1,wen2 Chinesisch
汉字 han4,zi4 chinesisches Schriftzeichen
汉语 han4,yu3 Mandarin
你好 ni3,hao3 Hallo
您好 nin2,hao3 Guten Tag
你们 ni3,men5 ihr
我们 wo3,men5 wir
他们 ta1,men5 sie
好人 hao3,ren2 guter Mensch
好学 hao4,xue2 wissbegierig|hao3,xue2 leicht zu lernen
朋友 peng2,you5 Freund
老师 lao3,shi1 Lehrer
妈妈 ma1,ma5 Mama
爸爸 ba4,ba5 Papa
日月 ri4,yue4 Sonne und Mond
明天 ming2,tian1 morgen
今天 jin1,tian1 heute
时间 shi2,jian1 Zeit
今年 jin1,nian2 dieses Jahr
多少 duo1,shao5 wie viel
多少钱 duo1,shao5,qian2 wie viel Geld
谢谢 xie4,xie5 danke
再见 zai4,jian4 auf Wiedersehen
上海 shang4,hai3 Shanghai
北京 bei3,jing1 Peking
重庆 chong2,qing4 Chongqing
银行 yin2,hang2 Bank
音乐 yin1,yue4 Musik
快乐 kuai4,le4 glücklich
快 kuai4 schnell
长大 zhang3,da4 erwachsen werden
长城 chang2,cheng2 Große Mauer
城 cheng2 Stadt
旅行 lü3,xing2 reisen
机场 ji1,chang3 Flughafen
地铁 di4,tie3 U-Bahn
车站 che1,zhan4 Bahnhof oder Haltestelle
酒店 jiu3,dian4 Hotel
火车 huo3,che1 Zug
火车站 huo3,che1,zhan4 Bahnhof
电影 dian4,ying3 Film
水果 shui3,guo3 Obst
苹果 ping2,guo3 Apfel
咖啡 ka1,fei1 Kaffee
吃饭 chi1,fan4 essen
喝水 he1,shui3 Wasser trinken
森林 sen1,lin2 Wald
睡觉 shui4,jiao4 schlafen
东西 dong1,xi5 Sache|dong1,xi1 Ost und West
喜欢 xi3,huan5 mögen
喜 xi3 Freude
欢 huan1 fröhlich|huan5 fröhlich
明白 ming2,bai5 verstehen
`;
const basics = {};
for (const line of raw.trim().split('\n')) {
    const space = line.indexOf(' '), key = line.slice(0, space);
    basics[key] = line.slice(space + 1).split('|').map(v => {
        const i = v.indexOf(' ');
        return [v.slice(0, i).replaceAll(',', ' '), v.slice(i + 1)];
    });
}
const baseProps = { 一: '一', 二: '一 一', 三: '一 一 一', 十: '一 丨', 人: '丿 ㇏', 八: '丿 ㇏', 入: '丿 ㇏', 口: '口', 木: '木', 水: '水', 日: '口 一', 月: '月', 山: '山', 女: '女', 子: '子', 大: '一 人', 森: '木 木 木', 明: '日 月', 林: '木 木', 好: '女 子', 中: '口 丨', 从: '人 人', 众: '人 人 人', 休: '亻 木', 妈: '女 马', 学: '⺍ 冖 子', 本: '木 一', 国: '囗 玉', 旅: '方 𠂉 𧘇', 我: '我' };
const toneRooms = [[], ['Vor dem Eingang'], ['Küche', 'Flur'], ['Wohnzimmer', 'Schlafzimmer'], ['Badezimmer', 'Garten'], ['Dach']];
const actionImages = {
    明: 'Ein Lichtblitz füllt den Raum. Es wird so hell, dass selbst die Schatten verschwinden.', 林: 'Zwei Baumstämme sprießen durch den Boden und verwandeln den Raum in ein Wäldchen.', 森: 'Dicht an dicht schießen Bäume empor, bis nur noch ein schmaler Pfad durch den Wald führt.', 学: 'Eine Tafel klappt auf. Mit jeder gelösten Aufgabe wächst sie um einen Meter.', 校: 'Die Schulglocke schrillt und eine ganze Klasse stürmt herein.', 好: 'Eine Jury hält gleichzeitig zehn goldene Daumen hoch. So gut war die Vorstellung!', 水: 'Eine Wasserfontäne schießt bis an die Decke und setzt alles unter Wasser.', 休: 'Ein riesiges Kissen fängt alles auf. Endlich eine Pause!', 银: 'Funken sprühen und alles überzieht sich mit glänzendem Silber.', 火: 'Eine Flamme springt von Funke zu Funke und taucht den Raum in rotes Licht.', 山: 'Der Boden hebt sich, bis ein schneebedeckter Gipfel die Decke durchbricht.', 口: 'Ein riesiger Mund öffnet sich und verschluckt die ganze Kulisse.', 门: 'Eine raumhohe Tür fällt zu und lässt sich nur einen Spalt weit öffnen.', 日: 'Eine glühende Sonne steigt auf und wärmt das Gesicht.', 月: 'Ein silberner Mond schwebt so tief, dass seine Krater zu greifen sind.', 马: 'Ein Pferd galoppiert mitten durch die Kulisse.', 你: 'Ein gewaltiger Scheinwerfer schwenkt direkt auf dich. Alle zeigen auf dich!', 木: 'Ein Baum schlägt Wurzeln mitten im Boden.', 雨: 'Eiskalte Tropfen trommeln immer lauter auf den Boden.'
};
// Visuelle Handlungen, die sich mit der bereits gewählten Besetzung kombinieren lassen.
const meaningImages = [
    [/Schule|school$/i, 'Eine Schulglocke läutet. Reihen winziger Pulte klappen auf, und eine Klasse nimmt Platz.'],
    [/Bank$|^bank$/i, 'Ein Tresor springt auf. Münzen rollen bis zum Bankschalter, wo sie zu hohen Stapeln anwachsen.'],
    [/^Hallo$|Guten Tag|^hello$/i, 'Zwei riesige Handschuhe winken einander so begeistert zu, dass alle stehen bleiben und zurückwinken.'],
    [/^Wald$|forest|Wäldchen/i, 'Wurzeln brechen aus dem Boden. In wenigen Sekunden stehen die Figuren mitten in einem dichten Wald.'],
    [/^lernen$|^üben$|^to study|^to learn/i, 'Eine Tafel klappt auf. Bei jedem richtig gelösten Rätsel springt ein goldenes Kreidestück in die Luft.'],
    [/^Mama$|^Mutter$|^mama|^mother/i, 'Ein riesiges Familienalbum fällt auf. Aus dem ersten Foto steigt die Mutter und breitet die Arme aus.'],
    [/^Papa$|^Vater$|^father/i, 'Ein Familienfoto wird riesengroß. Der Vater tritt aus dem Rahmen und hebt sein Kind auf die Schultern.'],
    [/^Zug$|^Bahnhof|^Haltestelle|^train station/i, 'Schienen wachsen aus dem Boden. Ein Zug hält quietschend, die Türen öffnen sich genau vor den Figuren.'],
    [/Kaffee|coffee/i, 'Duftender Kaffee quillt aus einer winzigen Tasse. Der Schaum hebt die Requisiten bis zur Decke.'],
    [/^essen$|^Mahlzeit$|^to eat/i, 'Ein gedeckter Tisch klappt aus dem Boden. Beim ersten Bissen schwebt ein Teller vor Freude in die Luft.'],
    [/^Wasser trinken|^trinken$|^to drink/i, 'Ein riesiges Glas kippt langsam. Der erste Schluck lässt das Glas mit einem tiefen Glockenton vibrieren.'],
    [/^Musik$|^music$/i, 'Die Requisiten werden zu Instrumenten. Ein einziger lauter Akkord lässt den Boden beben.'],
    [/^reisen$|^to travel/i, 'Ein Koffer schnappt auf. Eine Landkarte rollt quer durch den Raum und wird zum Weg in die Ferne.'],
    [/^Hotel$|^hotel$/i, 'Eine Empfangsglocke klingelt. Hunderte Zimmerschlüssel schweben vom Tresen in die Luft.'],
    [/^schlafen$|^Schlaf$|^to sleep/i, 'Ein riesiges Federbett sinkt herab. Im selben Augenblick beginnt der ganze Raum zu schnarchen.'],
    [/^schreiben$|^Schriftzeichen$|^to write/i, 'Ein riesiger Tintenpinsel tanzt über Papier. Seine Striche bleiben als schwarze Bänder in der Luft hängen.'],
    [/^lesen$|^Buch$|^to read/i, 'Ein Buch von der Größe einer Tür springt auf. Die Buchstaben hüpfen Zeile für Zeile laut vorlesend heraus.'],
    [/^hören$|^zuhören$|^to listen/i, 'Ein riesiges Ohr klappt auf und dreht sich zum leisesten Geräusch. Jedes Flüstern hallt laut zurück.'],
    [/^Lehrer$|^Lehrmeister|^teacher$/i, 'Ein Zeigestock saust über eine Tafel. Eine ganze Klasse schnellt hoch und ruft die Antwort im Chor.'],
    [/^Schüler$|^student$/i, 'Schulranzen springen auf die Stühle. Eine Schülerin hebt die Hand so hoch, dass sie die Zimmerdecke berührt.'],
    [/^lieben$|^Liebe$|^to love/i, 'Ein riesiges rotes Herz beginnt so heftig zu schlagen, dass alles ringsum mithüpft.'],
    [/^Freund$|^friend$/i, 'Zwei vertraute Hände greifen ineinander. Keine der Figuren lässt los, selbst als der Boden wackelt.'],
    [/^kaufen$|^to buy/i, 'Beim Bezahlen wird eine Münze zum Wagenrad. Sie rollt über die Ladentheke, und das Paket springt auf.'],
    [/^fragen$|^to ask/i, 'Ein riesiges Fragezeichen wächst in den Raum. Seine Spitze schwebt wartend vor dem Gesicht.'],
    [/^nein$|^Verneinung$|^not$/i, 'Ein rotes Stoppschild schießt aus dem Boden. Die ganze Kulisse hält mitten in der Bewegung an.'],
    [/^Zuhause$|^home$/i, 'Die Eingangstür des eigenen Zuhauses erscheint. Der vertraute Geruch strömt sofort durch den ganzen Raum.'],
    [/^Himmel$|^sky$/i, 'Die Decke öffnet sich. Über den Köpfen ziehen plötzlich Wolken bis zum Horizont.'],
    [/^Geld$|^money$/i, 'Geldscheine regnen herab. Ein Stapel Münzen wächst höher als die Tür.'],
    [/^Stadt$|^city$/i, 'Eine ganze Stadt klappt wie ein Pop-up-Buch auf. Zwischen den Requisiten fahren Miniaturbusse durch die Straßen.']
];
function visualMeaning(gloss) {
    return meaningImages.find(([pattern]) => pattern.test(gloss))?.[1] || '';
}
