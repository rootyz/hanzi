// The last two situations are reserved for the delayed speaking tests.
const labLessons = [
['今年','jīnnián','dieses Jahr',
'Sag, dass du dieses Jahr nach China fährst.|我今年去中国。','Frag, ob dein Gegenüber dieses Jahr reist.|你今年去旅行吗？','Erzähl, dass du dieses Jahr Mandarin lernst.|我今年学中文。','Sag, dass du dieses Jahr in Shanghai arbeitest.|我今年在上海工作。'],
['明天','míngtiān','morgen','Frag, ob dein Gegenüber morgen Zeit hat.|你明天有空吗？','Sag, dass du morgen kommst.|我明天来。','Verabschiede dich bis morgen.|明天见！','Erzähl, dass du morgen nach Hause fährst.|我明天回家。'],
['今天','jīntiān','heute','Sag, dass du heute beschäftigt bist.|我今天很忙。','Frag, welcher Wochentag heute ist.|今天星期几？','Erzähl, dass du heute zu Hause isst.|我今天在家吃饭。','Frag, ob es heute regnet.|今天下雨吗？'],
['朋友','péngyou','Freund oder Freundin','Stell jemanden als deinen Freund vor.|这是我的朋友。','Sag, dass dein Freund in China lebt.|我的朋友住在中国。','Frag, ob sie Freunde sind.|你们是朋友吗？','Erzähl, dass du mit einer Freundin reist.|我和朋友一起旅行。'],
['学校','xuéxiào','Schule','Frag nach dem Standort der Schule.|学校在哪儿？','Sag, dass du zur Schule gehst.|我去学校。','Erzähl, dass deine Schule groß ist.|我的学校很大。','Frag, ob die Schule weit weg ist.|学校远吗？'],
['老师','lǎoshī','Lehrkraft','Stell deine Lehrerin vor.|这是我的老师。','Sag, dass dein Vater Lehrer ist.|我爸爸是老师。','Frag, ob dein Gegenüber Lehrer ist.|你是老师吗？','Erzähl, dass die Lehrerin in Peking wohnt.|老师住在北京。'],
['学生','xuésheng','Schüler oder Student','Stell dich als Student vor.|我是学生。','Frag, ob sie auch Studentin ist.|她也是学生吗？','Erzähl, dass die Schüler hier essen.|学生在这儿吃饭。','Sag, dass dein Bruder Schüler ist.|我弟弟是学生。'],
['中文','Zhōngwén','Chinesisch (Sprache)','Sag, welche Sprache du lernst.|我学中文。','Frag, ob jemand Chinesisch spricht.|你会说中文吗？','Sag, dass du gern Chinesisch liest.|我喜欢读中文。','Erzähl, dass deine Freundin Chinesisch unterrichtet.|我朋友教中文。'],
['火车','huǒchē','Zug','Sag, dass du mit dem Zug fährst.|我坐火车去。','Frag, wann der Zug kommt.|火车什么时候来？','Erzähl, dass der Zug sehr schnell ist.|火车很快。','Frag, ob es einen Zug nach Shanghai gibt.|有去上海的火车吗？'],
['飞机','fēijī','Flugzeug','Sag, dass du mit dem Flugzeug kommst.|我坐飞机来。','Frag, wann das Flugzeug startet.|飞机几点起飞？','Sag, dass dein Flugzeug angekommen ist.|我的飞机到了。','Erzähl, dass du zum ersten Mal fliegst.|我是第一次坐飞机。'],
['苹果','píngguǒ','Apfel','Bestelle zwei Äpfel.|我要两个苹果。','Frag nach dem Preis eines Apfels.|一个苹果多少钱？','Sag, dass der Apfel sehr süß ist.|这个苹果很甜。','Biete deinem Gast einen Apfel an.|你想吃个苹果吗？'],
['银行','yínháng','Bank (Geldinstitut)','Frag nach der nächsten Bank.|最近的银行在哪儿？','Sag, dass du zur Bank gehst.|我去银行。','Frag, ob die Bank heute geöffnet ist.|银行今天开门吗？','Erzähl, dass deine Schwester in einer Bank arbeitet.|我姐姐在银行工作。'],
['酒店','jiǔdiàn','Hotel','Sag, dass du im Hotel wohnst.|我住在酒店。','Frag, wo das Hotel liegt.|酒店在哪儿？','Sag, dass dein Hotel am Bahnhof liegt.|我的酒店在车站旁边。','Frag, ob es hier ein Hotel gibt.|这儿有酒店吗？'],
['车站','chēzhàn','Haltestelle oder Bahnhof','Frag nach dem Weg zum Bahnhof.|车站怎么走？','Sag, dass du an der Haltestelle wartest.|我在车站等。','Schlage ein Treffen am Bahnhof vor.|我们在车站见吧。','Frag, ob die Haltestelle weit entfernt ist.|车站远吗？'],
['手机','shǒujī','Handy','Sag, dass du dein Handy suchst.|我在找我的手机。','Bitte darum, ein Handy benutzen zu dürfen.|我可以用一下你的手机吗？','Sag, dass dein Handy keinen Strom mehr hat.|我的手机没电了。','Frag, wessen Handy das ist.|这是谁的手机？'],
['咖啡','kāfēi','Kaffee','Bestelle einen Kaffee.|我要一杯咖啡。','Frag, ob dein Gegenüber Kaffee trinkt.|你喝咖啡吗？','Sag, dass dir der Kaffee zu heiß ist.|咖啡太烫了。','Erzähl, dass du morgens gern Kaffee trinkst.|我早上喜欢喝咖啡。'],
['米饭','mǐfàn','gekochter Reis','Bestelle eine Schale Reis.|我要一碗米饭。','Frag, ob es Reis gibt.|有米饭吗？','Bitte um etwas mehr Reis.|请再给我一点米饭。','Sag, dass du heute Reis essen möchtest.|我今天想吃米饭。'],
['面条','miàntiáo','Nudeln','Bestelle eine Schale Nudeln.|我要一碗面条。','Frag, ob jemand gern Nudeln isst.|你喜欢吃面条吗？','Sag, dass die Nudeln lecker sind.|面条很好吃。','Erzähl, dass du abends Nudeln kochst.|我晚上煮面条。'],
['门票','ménpiào','Eintrittskarte','Frag nach dem Preis einer Eintrittskarte.|门票多少钱？','Bitte um zwei Eintrittskarten.|我要两张门票。','Frag, wo du Eintrittskarten kaufen kannst.|在哪儿可以买门票？','Sag, dass du die Eintrittskarte schon gekauft hast.|我已经买了门票。'],
['照片','zhàopiàn','Foto','Zeige jemandem dein Foto.|这是我的照片。','Bitte darum, ein Foto sehen zu dürfen.|我可以看看照片吗？','Bitte deinen Freund, dir das Foto zu schicken.|请把照片发给我。','Sag, dass dir dieses Foto gefällt.|我喜欢这张照片。'],
['时间','shíjiān','Zeit','Frag, ob dein Gegenüber Zeit hat.|你有时间吗？','Sag, dass du jetzt keine Zeit hast.|我现在没有时间。','Sag, dass ihr noch etwas Zeit habt.|我们还有一点时间。','Erzähl, dass du am Wochenende Zeit hast.|我周末有时间。'],
['天气','tiānqì','Wetter','Frag, wie das Wetter heute ist.|今天天气怎么样？','Sag, dass das Wetter schön ist.|天气很好。','Frag nach dem Wetter in Peking.|北京的天气怎么样？','Sag, dass das Wetter gestern schlecht war.|昨天天气不好。'],
['附近','fùjìn','in der Nähe','Frag, ob es in der Nähe eine Bank gibt.|附近有银行吗？','Sag, dass du in der Nähe wohnst.|我住在附近。','Frag, ob man in der Nähe essen kann.|附近有吃饭的地方吗？','Erzähl, dass dein Freund in der Nähe arbeitet.|我朋友在附近工作。'],
['一起','yìqǐ','zusammen','Schlage vor, zusammen zu essen.|我们一起吃饭吧。','Bitte jemanden, zusammen mit dir zu gehen.|跟我一起走吧。','Frag, ob ihr zusammen lernen wollt.|我们一起学习好吗？','Erzähl, dass ihr zusammen nach China fahrt.|我们一起去中国。']
].map(([term,py,meaning,...scenes]) => ({term,py,meaning,scenes:scenes.map(s => s.split('|'))}));

const labTonePairs = [
    {key:'3/4', items:[['买','mǎi','kaufen','mai3','购买','einkaufen'],['卖','mài','verkaufen','mai4','出卖','verkaufen oder verraten']]},
    {key:'1/2', items:[['汤','tāng','Suppe','tang1'],['糖','táng','Zucker','tang2']]},
    {key:'1/4', items:[['书','shū','Buch','shu1','书包','Schultasche'],['树','shù','Baum','shu4','树木','Bäume']]},
    {key:'1/3', items:[['妈','mā','Mama','ma1','妈妈','Mama'],['马','mǎ','Pferd','ma3','马车','Pferdewagen']]}
];
const labWritingSeeds = [
    ['目','mù','Auge'],['日','rì','Sonne'],['月','yuè','Mond'],['木','mù','Baum, Holz'],
    ['本','běn','Wurzel, Ursprung'],['人','rén','Mensch'],['入','rù','hineingehen'],['口','kǒu','Mund'],
    ['土','tǔ','Erde'],['士','shì','Gelehrter'],['大','dà','groß'],['太','tài','zu, übermäßig']
];

// Decision questions use the same tone contrast in a complete utterance.
const labToneScenes = {
    '3/4': ['Was will die Person mit dem Auto machen?', ['我想买车。','Ich suche ein Auto.'], ['我想卖车。','Ich suche einen Käufer.']],
    '1/2': ['Was sollst du reichen?', ['请给我汤。','Eine Schale Suppe.'], ['请给我糖。','Etwas Zucker.']],
    '1/4': ['Was zeichnet die Person?', ['我画了一本书。','Etwas zum Lesen.'], ['我画了一棵树。','Eine Pflanze.']],
    '1/3': ['Wen oder was hat die Person gesehen?', ['我看见我妈了。','Ein Familienmitglied.'], ['我看见马了。','Ein Tier.']]
};
