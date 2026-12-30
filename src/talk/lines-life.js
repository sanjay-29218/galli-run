// What people answer to the player: who they are, what they just did, and what they ask for.
// {name}, {place}, {way}, {pay}, {price}, {food}, {m} are filled in by speak.js.
export default `
# hello any
नमस्ते हजुर! | Namaste to you!
नमस्कार, सन्चै हुनुहुन्छ? | Namaskar, are you well?
ए, नमस्ते। भन्नुस् न। | Oh, namaste. Tell me.
नमस्ते, के छ खबर? | Namaste, what’s the news?
# hello again
ए, तपाईं फेरि! नमस्ते! | Oh, you again! Namaste!
ओहो, फेरि भेट भयो! | Well, we meet again!
तपाईंलाई चिनेँ नि! | I know you!
फेरि आउनुभयो, राम्रो लाग्यो। | You came back. That’s nice.
नमस्ते, चिनेको अनुहार! | Namaste, a familiar face!
# hello again child
ए, अस्तिको साथी! | Hey, our friend from before!
फेरि आउनुभयो! | You came back!
# hello helped
मेरो काम गर्ने मान्छे आउनुभयो! चिया खाने? | Here comes my helper! Tea?
त्यो दिनको गुन बिर्सेको छैन। | I haven’t forgotten what you did for me.
तपाईंको कुरा घरमा पनि गरेँ। | I told them about you at home.
# hello fed
फेरि भोक लाग्यो? | Hungry again?
मेरो स्वाद तान्यो हैन? | My food brought you back, didn’t it?
# hello guided
अस्ति भेट्टाउनुभयो त बाटो? | Did you find the way last time?
पुग्नुभयो त अस्ति? | Did you get there in the end?
# hello wronged adult
ए, तपाईं! आज चाहिँ हेरेर हिँड्नुस् है। | Oh, it’s you! Watch your step today.
मेरो काँधले तपाईंलाई चिन्छ। | My shoulder remembers you.
अस्तिको धक्का बिर्सिदिएँ, ल। | All right, I’ve forgiven that shove.
# deed adult bumped
भर्खरै ठोक्किनुभयो, अब त बिस्तारै। | You just walked into someone. Slowly now.
आँखा अगाडि राख्नुस्, खुट्टा आफैँ मिल्छ। | Eyes ahead, and the feet will follow.
हतार नगर्नुस्, गल्ली कतै जाँदैन। | Don’t rush, the lane isn’t going anywhere.
धक्का दिनेले पहिले “सरी” भन्नुपर्छ। | Whoever shoves says sorry first.
ठेलमठेल त बसमा मात्र हुनुपर्ने। | Pushing is only for buses.
# deed adult ownbump
तपाईंले नै हो नि मलाई ठेलेको! ल, ठीकै छ। | It was you who pushed me! Never mind, then.
माफी माग्न आउनुभएको? भयो, मन सफा छ। | Come to say sorry? It’s fine, no hard feelings.
काँध अझै दुख्दै छ, तर रिस मर्‍यो। | My shoulder still hurts, but the anger’s gone.
# deed local/monk reckless
त्यसरी गाडी चलाउने तपाईं नै हो? | Was it you driving like that?
बिस्तारै चलाउनुस्, यहाँ बच्चा खेल्छन्। | Drive slowly, children play here.
ब्रेक भन्ने कुरा पनि हुन्छ, थाहा छ? | There’s such a thing as brakes, you know?
हाम्रो गल्ली दौडको मैदान होइन। | Our lane is not a race track.
त्यो गतिमा त कागले पनि ज्यान जोगायो। | At that speed even the crows ran for it.
टायरको आवाजले मेरो चिया पोखियो। | Your tyres made me spill my tea.
# deed adult crashed
गाडीलाई के भयो? तपाईंलाई चाहिँ ठीक छ? | What happened to the car? Are you all right?
त्यो आवाज तपाईंको थियो? चोट लाग्यो? | Was that crash you? Are you hurt?
ठक्कर त सुनेँ, मान्छे ठीक भए पुग्छ। | I heard the bang. As long as people are fine.
# deed local/monk helmet
हेल्मेट लगाउने मान्छे, स्याबास! | Somebody who wears a helmet, well done!
हेल्मेट राम्रो छ, टाउको त एउटै हुन्छ। | Nice helmet. You only get one head.
तपाईंलाई देखेर मेरो छोराले पनि लगाए हुन्थ्यो। | I wish my son would learn that from you.
# deed local/monk jobdone
काम सकेको अनुहार हो यो, हैन? | That’s the face of a finished job, isn’t it?
मिहिनेत देखेँ, पैसा पनि पाउनुभयो होला। | I saw you work. I hope it paid.
काम सकियो भने अब चिया। | Work’s done? Then it’s tea.
तपाईंजस्तो छिटो कुरियर टोलमा छैन। | There’s no courier as quick as you round here.
# deed local/monk blood
हजुर, रगत देखिन्छ! पहिले हात धुनुस्। | There’s blood on you! Wash your hands first.
के भयो? म त डराएँ। | What happened? You frightened me.
यहाँ झगडा नगर्नुस् है, सबै आफ्नै मान्छे हुन्। | No fighting here, please. We’re all neighbours.
त्यो हेर्न सकिनँ मैले। शान्त हुनुस्। | I couldn’t watch that. Calm down.
# deed adult hurt
तपाईंलाई चोट लागेको छ, एकछिन बस्नुस्। | You’re hurt. Sit down for a moment.
अनुहार सेतो भयो, पानी पिउनुस्। | You’ve gone pale. Drink some water.
अस्पताल जानुस्, नमस्ते पछि गरौँला। | Go to a hospital. We can say namaste later.
ऐया, मलाई नै दुख्यो हेर्दा। | Ouch, it hurts just to look at you.
# deed child bumped/reckless/crashed/blood/hurt
सरले भन्नुहुन्छ, बाटो काट्दा दुवैतिर हेर्नू। | Sir says to look both ways.
तपाईंलाई दुखेको छ? मेरो टाँसो लिनुस्। | Does it hurt? You can have my plaster.
ममीले भन्नुहुन्छ, बिस्तारै जानू। | Mummy says to go slowly.
# joke local/monk
बसमा सिट पाएँ, अनि थाहा पाएँ बस नै गलत। | I got a seat on the bus. Then I found it was the wrong bus.
“पाँच मिनेटमा आइपुग्छु” भन्नेहरू अझै ओछ्यानमै हुन्छन्। | People who say “there in five minutes” are still in bed.
मेरो घडी नेपाली हो, सधैँ अलि पछि। | My watch is Nepali. Always a little late.
डाक्टरले भन्यो चिनी छोड। चिनी कहिले समातेको थिएँ र! | The doctor says let go of sugar. I never held it!
खाल्डो छल्दाछल्दै घर नै छलेछु। | I dodged so many potholes I missed my own house.
वाइफाइ छ भनेर बसेको, चिया पो रहेछ। | I sat down for the wifi. Turns out they had tea.
बाँदरले मेरो चस्मा लग्यो, अब ऊ मलाई राम्ररी चिन्छ। | A monkey took my glasses. Now he sees me clearly.
बत्ती गएको बेला छिमेकी सबैभन्दा राम्रा देखिन्छन्। | Neighbours look their best in a power cut.
मोटरसाइकलमा चार जना? होइन, पाँचौँ झोलामा छ। | Four on a motorbike? No, the fifth is in the bag.
नापेको दूरी आधा किलोमिटर, सोधेको दूरी “यहीँ त हो”। | Measured: half a kilometre. Asked: “it’s just here”.
घरबाट म्यासेज आयो, “केही भएको छैन”। अब झन् डर लाग्यो। | A message from home: “it’s nothing”. Now I’m really afraid.
हाम्रो टोलको गाई ट्राफिक नियम जान्दछ, मान्छे जान्दैन। | Our cow knows the traffic rules. The people don’t.
पसलेलाई सोधेँ “ताजा छ?” उसले मलाई हेर्‍यो, माछाले पनि। | I asked “is it fresh?” The seller looked at me. So did the fish.
मेरो बाजेको साइकलमा तीन कुरा चल्दैन: बाँकी सबै चल्छ। | Three things on grandpa’s bicycle don’t work. The rest rattles.
मोमो दस पिस भन्छन्, गन्दागन्दै सकिन्छ। | Ten momo, they say. They’re gone before you’ve counted.
नेपालीमा “भोलि” भनेको दिन होइन, आशा हो। | “Tomorrow” isn’t a day here, it’s a hope.
छाता किनेपछि पानी पर्न छोड्यो। सहरको सेवा गरेँ। | I bought an umbrella and the rain stopped. A public service.
गुन्द्रुक भनेको साग होइन, धैर्य हो। | Gundruk isn’t a vegetable. It’s patience.
कुखुराले बाटो किन काट्यो? माइक्रोवालाले बोलायो। | Why did the chicken cross the road? The micro boy called it.
यति सोध्यो: “मान्छे साँच्चै हुन्छ?” | The yeti asked: do people really exist?
# joke child
कमिलाले हात्तीलाई भन्यो: नठेल न! | The ant told the elephant: stop pushing!
केराले किन सधैँ लुगा लगाउँछ? चिसो लाग्छ! | Why does the banana wear a coat? It’s cold!
सरले सोध्नुभयो दुई र दुई? मैले भनेँ, सजिलो छ! | Sir asked two and two. I said, that’s easy!
बिरालोले होमवर्क गर्छ? गर्दैन, त्यसैले खुसी छ। | Do cats do homework? No. That’s why they’re happy.
भूतलाई के मन पर्छ? भूतभूते चाउचाउ! | What do ghosts eat? Boo-dles!
# rumour local/monk
बूढानीलकण्ठतिर चितुवा देखियो रे, पक्का होइन। | A leopard was seen up at Budhanilkantha, they say. Not sure.
त्यो पुरानो घरमुनि सुनको घैँटो छ रे। | There’s a pot of gold under that old house, they say.
सरकारले खाल्डो पुर्ने रे। फेरि। | They’re going to fill the potholes. Again.
बागमती फेरि सफा हुँदै छ, माछा देख्नेहरू छन्। | The Bagmati is getting cleaner. Some have seen fish.
बाँदरहरूले आफ्नो नेता फेरे रे स्वयम्भूमा। | The monkeys of Swayambhu have a new leader, I hear.
राति बाह्र बजे रानी पोखरीमा कोही रुन्छ रे। | They say somebody weeps at Rani Pokhari at midnight.
मोमोको भाउ बढ्दै छ, यो चाहिँ साँचो हो। | Momo are going up. That one is true.
एक जना कुरियर छ रे, गल्ली भित्तै चढ्छ। तपाईं त होइन? | There’s a courier who runs like the wind, they say. Not you?
तीनधाराको पानी खाए बुद्धि आउँछ रे। मैले दुई पटक खाएँ। | Water from Teendhara makes you clever, they say. I drank twice.
सुरुङ छ रे हनुमानढोकादेखि पाटनसम्म। | There’s a tunnel from Hanuman Dhoka to Patan, they say.
भोलि बत्ती जान्छ रे, मोबाइल चार्ज गर्नुस्। | A power cut tomorrow, I hear. Charge your phone.
त्यो चिया पसलमा फिलिमको हिरो आएको थियो रे। | A film star had tea at that stall, they say.
चक्रपथमा राति भूत होइन, ट्रक हुन्छ। त्यो झन् डरलाग्दो। | No ghosts on the Ring Road at night. Trucks. That’s worse.
टोलको भाले ठीक चार बजेर सात मिनेटमा बास्छ, नापेको छु। | Our rooster crows at 4:07 exactly. I’ve timed it.
हिमाल अलि अलि बढ्दै छ रे, हामी चाहिँ घट्दै। | The mountains grow a little each year, they say. We shrink.
छिमेकीले चिट्ठामा टिभी पारे रे, अहिले सबै आफन्त भए। | The neighbour won a television. Now everybody’s family.
# rumour child
हाम्रो स्कुलमा भूत छ रे, तर बिदामा मात्र आउँछ। | Our school has a ghost, but only in the holidays.
त्यो रुखमा बाँदरको घर छ, मैले देखेको! | Monkeys live in that tree. I saw it!
भोलि स्कुलमा मेला लाग्छ रे! | There’s a fair at school tomorrow, they say!
# tip any
काम खोज्दै हुनुहुन्छ? {place}मा एउटा छ, {m}। | Looking for work? There’s a job at {place}, {m}.
{place}तिर जानुस्, त्यहाँ कसैलाई मान्छे चाहिएको छ। | Go over to {place}, somebody needs a hand there.
सुन्नुस्, {place}मा काम पाइन्छ रे। राम्रो पैसा। | Listen, there’s work at {place}. Decent money.
मेरो साथीले भन्यो, {place}मा सहयोगी चाहियो रे। | A friend says they need help at {place}.
पैसा कमाउने हो? {place}, {m}। मैले भनेको भन्नुस्। | Want to earn? {place}, {m}. Say I sent you.
# notip any
अहिले त कतै काम सुनेको छैन। | I haven’t heard of any work just now.
आज कामको खबर छैन, भोलि सोध्नुस्। | No news of work today. Ask tomorrow.
# offer nuts
बदाम खानुस्, भर्खर भुटेको। {price} रुपैयाँ। | Peanuts, freshly roasted. Rs {price}.
नुन खुर्सानीसँग बदाम, {price} मात्र। | Peanuts with chilli salt, only Rs {price}.
# offer tea
एक कप चिया? {price} रुपैयाँ, अदुवा सहित। | A cup of tea? Rs {price}, with ginger.
तातो चिया, {price}। बिस्कुट म दिन्छु। | Hot tea, Rs {price}. The biscuit’s on me.
# offer fruit
जुनार मिठो छ, चाख्नुस्। {price} रुपैयाँ। | These oranges are sweet, try one. Rs {price}.
केरा दुईवटा {price}, बाटोमा खानुस्। | Two bananas for Rs {price}, eat on the way.
# offer samosa
समोसा तातै छ, {price} रुपैयाँ जोडी। | The samosas are hot, Rs {price} a pair.
कागतमा समोसा, माथि अचार। {price}। | Samosa in paper, pickle on top. Rs {price}.
# offer sel
सेल रोटी र आलुको अचार, {price} रुपैयाँ। | Sel roti and potato pickle, Rs {price}.
भर्खर तारेको सेल, {price} मात्र। | Sel roti straight from the oil, only Rs {price}.
# offer corn
मकै पोलेको छु, {price} रुपैयाँ। कागती पनि छ। | Roasted corn, Rs {price}. With lime.
# offer chatpate
चटपटे बनाइदिऊँ? {price} रुपैयाँ, पिरो कति? | Shall I mix you a chatpate? Rs {price}. How hot?
# eaten any
मिठो छ नि? फेरि आउनुस्। | Good, isn’t it? Come again.
खाएर बल आयो? अब दगुर्नुस्। | Feeling stronger? Now run.
बिस्तारै खानुस्, कसैले खोस्दैन। | Eat slowly, nobody will take it away.
राम्रोसँग चपाउनुस्, तातो छ। | Chew well, it’s hot.
# poor any
पैसा पुगेन? भयो, अर्को पटक। | Not enough money? Never mind, next time.
खुद्रा छैन? पछि आउनुस् न। | Short of change? Come back later.
# ask bag
यो झोला {place}सम्म पुर्‍याइदिनुहुन्छ? {pay} रुपैयाँ दिन्छु। | Would you take this bag to {place}? I’ll give Rs {pay}.
मेरो खुट्टा थाक्यो, झोला {place}मा दिदी कुर्दै छिन्। {pay} दिन्छु। | My legs are tired. My sister’s waiting at {place} for this bag. Rs {pay}.
औषधिको पोको हो, {place}मा चाहिएको छ। {pay} रुपैयाँ। | It’s a packet of medicine, needed at {place}. Rs {pay}.
टिफिन बिर्सेर गए, {place}सम्म लगिदिनुस् न। {pay} पक्का। | They forgot their lunchbox. Take it to {place}? Rs {pay}, promise.
# ask goat
मेरो बाख्रो {place}तिर भाग्यो! खोजिदिनुहुन्छ? {pay} रुपैयाँ। | My goat ran off towards {place}! Will you find it? Rs {pay}.
डोरी चुँडालेर बाख्रो {place}तिर गयो। भेटे {pay} दिन्छु। | The goat broke its rope and went towards {place}. Rs {pay} if you find it.
# ask adult photo
{place}को फोटो चाहियो, छोरीलाई पठाउन। {pay} दिन्छु। | I need a photo of {place} to send my daughter. Rs {pay}.
मेरो फोनको क्यामेरा फुट्यो। {place}को एउटा फोटो, {pay} रुपैयाँ? | My phone camera broke. One photo of {place} for Rs {pay}?
पसलको भित्तामा {place}को फोटो राख्ने मन छ। {pay} लिनुस्। | I want {place} on my shop wall. A photo for Rs {pay}?
# ask child photo
गृहकार्यमा {place}को फोटो चाहियो। खिचिदिनुहुन्छ? | I need a photo of {place} for homework. Will you take one?
# go bag
धन्यवाद! सिधा जानुस्, बाटो नक्सामा छ। | Thank you! The way is on your map.
नहल्लाउनुस् है, भित्र अचार छ। | Don’t shake it, there’s pickle inside.
# go goat
सानो, खैरो, अनि सारै जिद्दी। | Small, brown and very stubborn.
नाम फुच्ची हो, बोलाए आउँदिन। | Her name is Phuchchi. She won’t come when called.
# go photo
अगाडिबाट, सिधा समातेर है! | From the front, and hold it straight!
त्यहाँ पुगेर एकछिन रोकिनुस्, अनि खिच्नुस्। | Stand still there a moment, then shoot.
# reach bag
ए, झोला आइपुग्यो! धन्यवाद है। | Oh, the bag’s here! Thank you.
कति छिटो! यो लिनुस् पैसा। | So quick! Here’s your money.
# reach goat
भेटियो! म्याँ भन्दै छे, घर पठाइदिन्छौँ। | Found! She’s bleating. We’ll send her home.
यहाँ पो रहिछ, साग खाँदै! | Here she is, eating somebody’s greens!
# reach adult photo
कस्तो राम्रो फोटो! पैसा पठाइदिएँ। | What a fine photo! I’ve sent the money.
वाह! फ्रेममा राख्छु म यो। | Wow! This one goes in a frame.
# reach child
धन्यवाद! सरले तारा दिनुहुन्छ! | Thank you! Sir will give me a star!
# no any
ल ठीक छ, अरू कसैलाई भन्छु। | All right, I’ll ask somebody else.
केही छैन, हतार होला तपाईंलाई। | Never mind, you must be in a hurry.
हुन्छ हुन्छ, फेरि भेटौँला। | That’s fine. See you again.
# where any
कहाँ जाने हजुर? | Where do you want to go?
बाटो? सोध्नुस् न, सबै थाहा छ। | The way? Just ask, I know them all.
कता जान खोज्नुभएको? | Where are you trying to get to?
# where tourist
म पनि नयाँ हुँ, तर नक्सा छ मसँग! | I’m new here too, but I have a map!
# where child
मलाई थाहा छ! कहाँ जाने? | I know! Where to?
# far any
त्यो त यहाँबाट टाढा छ, ट्याक्सी लिनुस्। | That’s far from here, take a taxi.
# bye any
ल त, बिस्तारै जानुस्। | All right then, go carefully.
फेरि भेटौँला! | See you again!
राम्रोसँग जानुहोला। | Go well.
हुन्छ त, नमस्ते। | Very well, namaste.
समय मिले फेरि आउनुस्। | Come again when you have time.
# bye granny/grandpa
भगवान्ले रक्षा गरून्। | God keep you.
बाटोमा केही खाएर जानू है। | Eat something on the way.
# bye child
टाटा! बाईबाई! | Ta-ta! Bye-bye!
भोलि पनि आउनुस् है! | Come tomorrow too!
# bye monk
शान्तिसँग जानुस्। | Go in peace.
# bye night
उज्यालो बाटोबाट जानुस् है। | Take the lit streets, all right?
राम्रोसँग सुत्नुस्, शुभ रात्रि। | Sleep well, good night.
# bye rain
नभिजी पुग्नुस्! | Get there dry!
# plan veg/shop
पसल सात बजे बन्द गरेर घर जान्छु। | I close at seven and go home.
भोलि नयाँ माल ल्याउनु छ। | I must fetch new stock tomorrow.
# plan porter
अर्को भारी पाए फेरि हिँड्छु। | If another load comes, I’m off again.
आज दुई भारी बाँकी छ, अनि भात। | Two more loads today, then rice.
# plan monk
साँझको पूजामा फर्कनुपर्छ। | I must be back for the evening puja.
दिउँसो किताब पढ्छु, साँझ बत्ती बाल्छु। | I read in the afternoon and light lamps at dusk.
# plan child
गृहकार्य सकेर खेल्न जाने हो। | Homework first, then I go and play.
साथीको घरमा क्यारेम खेल्ने! | Carrom at my friend’s house!
# plan student
ट्युसन छ बजे, अनि घर। | Tuition at six, then home.
साथीहरूसँग चटपटे खाएर घर जान्छु। | Chatpate with friends, then home.
# plan granny
भजन गाउन साँझ मन्दिर जान्छु। | I go to the temple at dusk to sing bhajans.
नातिलाई स्कुलबाट लिन जानुछ। | I have to fetch my grandchild from school.
# plan grandpa
साथी कुरेको, चेस एक बाजी बाँकी छ। | Waiting for a friend. We have a chess game to finish.
औषधि किन्ने, अनि बाटो लाग्ने। | Buy my medicine, then off I go.
# plan taxi
आज पन्ध्र ट्रिप पुगे घर जान्छु। | Fifteen trips today, then I go home.
गाडी धोएर बेलुकी एयरपोर्टतिर लाग्छु। | I’ll wash the car and work the airport tonight.
# plan tourist
भोलि सूर्योदय हेर्न स्वयम्भू जाने। | Tomorrow I’m going to Swayambhu for sunrise.
आज सबै मन्दिर हेर्ने। होइन, तीनवटा। | All the temples today. No, three.
# plan mason
आज गारो सकेर भोलि झ्याल राख्छौँ। | We finish the wall today and set the window tomorrow.
पाँच बजे हात धोएर घर। | At five I wash my hands and go home.
# plan office
पाँच बजे निस्केर तरकारी किन्छु। | I leave at five and buy vegetables.
बैंक, बिजुलीको बिल, अनि अफिस। | The bank, the electricity bill, then the office.
# plan priest
दुई घरमा पूजा छ आज। | I have pujas in two houses today.
साँझको आरतीसम्म यहीँ हुन्छु। | I’m here until the evening aarti.
# plan traffic
ड्युटी आठ बजेसम्म, अनि खुट्टा पानीमा। | On duty till eight, then my feet go in water.
भोलि बिहान पाँच बजे फेरि यहीँ। | Here again tomorrow at five.
# plan tailor
दुईवटा कोट आज दिनुपर्छ। | Two coats have to be ready today.
नमाजपछि फेरि सिलाइ। | After prayers, back to sewing.
# plan home
साँझको खाना, अनि सिरियल। | Dinner, and then my serial.
बैंकमा समूहको पैसा राख्न जाँदै छु। | I’m taking the group’s savings to the bank.
# plan tea
बिहान चार बजे चुलो बल्छ, राति नौ बजे निभ्छ। | The stove goes on at four and off at nine.
दूध सकियो, लिन पठाएको छु। | Milk’s run out. I’ve sent for more.
# plan youth
फुटसल, अनि मोमो। | Futsal, then momo.
चारवटा डेलिभरी बाँकी छ। | Four deliveries to go.
# plan guide
दिउँसो एउटा समूह आउँछ, सोह्र जना। | A group comes this afternoon, sixteen people.
भोलि बिहान पाटन, दिउँसो भक्तपुर। | Patan tomorrow morning, Bhaktapur after lunch.
# plan teacher
चौध कपी जाँच्न बाँकी छ। | Fourteen papers left to mark.
साँझ छोरालाई पढाउने, त्यो झन् गाह्रो। | Tonight I teach my own son. That’s harder.
# mood local happy
आज मन खुसी छ, कारण नसोध्नुस्। | I’m happy today. Don’t ask why.
बिहानै राम्रो खबर आयो! | Good news came this morning!
# mood local tired
हिजो निद्रा परेन, माफ गर्नुहोला। | I didn’t sleep last night, forgive me.
खुट्टा थाक्यो, तर दिन बाँकी छ। | My legs are done, but the day isn’t.
# mood local proud
छोरीको नतिजा आयो, पहिलो भई! | My girl’s results are in. She came first!
टोलमा मेरो नाम सबैले चिन्छन्। | Everybody here knows my name.
# mood local wistful
आज पुराना दिन सम्झिँदै छु। | I’m thinking of the old days today.
भाइ कतारमा छ, हिजो फोन आयो। | My brother’s in Qatar. He rang yesterday.
# mood local busy
कुरा छोटो गरौँ है, काम छ। | Let’s keep it short, I’ve work to do.
एक मिनेट, एउटै मिनेट! | One minute, just one minute!
`
