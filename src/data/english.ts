import { RawLessonData } from '../types';

export const ENGLISH_LESSONS: RawLessonData[] = [
  // ======================== PERIOD 1 (Book pp. 6 - 48) ========================
  {
    id: 'eng_p1_u1_vocab',
    subject: 'english',
    period: 'period1',
    title: 'Unit 1 (ص 6–19): Big Changes — القراءة والمفردات ورؤية 2030',
    questions: [
      {
        q: 'In modern Saudi history, when did King Abdulaziz regain Riyadh and unify the Kingdom of Saudi Arabia?',
        options: [
          'Regained Riyadh in 1932 and officially unified the Kingdom in 1958',
          'Regained Riyadh in 1902 and unified the Kingdom on Sept 23, 1932',
          'Regained Riyadh in 1957 and officially unified the Kingdom in 1971',
          'Regained Riyadh in 1969 and officially unified the Kingdom in 1985'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 12, lesson: 'Unit 1: Listen and Discuss (p. 6)', period: 'period1', difficulty: 'easy' },
        hint: 'تذكّر تاريخ استرداد الرياض وقصر المصمك ثم تاريخ اليوم الوطني لتوحيد المملكة.',
        explanation: 'استرد الملك عبدالعزيز الرياض (قصر المصمك) عام 1902، وتم توحيد المملكة العربية السعودية في 23 سبتمبر 1932.',
        trap: 'لا تخلط بين عام 1902 (استرداد الرياض) وعام 1932 (التوحيد الرسمي للمملكة).'
      },
      {
        q: 'Which statement about the history and landmarks of the United Arab Emirates (UAE) is TRUE?',
        options: [
          'It consists of 10 emirates and first discovered oil reserves in 1973',
          'It was founded in 1958 and first introduced the UAE dirham in 1963',
          'It is a federation of 7 emirates founded in 1971 with the dirham in 1973',
          'Burj Khalifa is located in Abu Dhabi while Yas Marina Circuit is in Dubai'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 12, lesson: 'Unit 1: Listen and Discuss (p. 6)', period: 'period1', difficulty: 'medium' },
        hint: 'تأكد من عدد الإمارات السبع وسنة التأسيس 1971 وسنة إطلاق الدرهم 1973.',
        explanation: 'الإمارات العربية المتحدة اتحاد من 7 إمارات تأسس عام 1971 بعد اكتشاف النفط عام 1958، وأطلقت عملة الدرهم عام 1973، ويقع برج خليفة في دبي وحلبة ياس مارينا في أبوظبي.',
        trap: 'العدد الصحيح 7 إمارات وليس 10، وإطلاق الدرهم عام 1973 وليس 1963.'
      },
      {
        q: 'Who became the youngest astronaut at age 28 aboard STS-51G Discovery in June 1985 to help launch ARABSAT?',
        options: [
          'HRH Prince Sultan bin Salman Al-Saud',
          'Neil Armstrong, commander of Apollo',
          'Tim Berners-Lee, creator of the Web',
          'Robert Cailliau, co-author at CERN'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 13, lesson: 'Unit 1: The Space Race (p. 7)', period: 'period1', difficulty: 'easy' },
        hint: 'المهمة كانت لإطلاق القمر الصناعي العربي ARABSAT عام 1985.',
        explanation: 'شارك صاحب السمو الملكي الأمير سلطان بن سلمان آل سعود عام 1985 في رحلة المكوك ديسكفري STS-51G عن عمر 28 عاماً كأصغر رائد فضاء وساهم في إطلاق قمر عربسات.',
        trap: 'نيل أرمسترونغ قاد رحلة أبولو 11 عام 1969، وليس رحلة عربسات عام 1985.'
      },
      {
        q: 'What does the English expression "to take for granted" mean?',
        options: [
          'To send a satellite into space',
          'To provide a place for events',
          'To produce a visible change',
          'To accept as part of life'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 13, lesson: 'Unit 1: Quick Check Vocabulary (p. 7)', period: 'period1', difficulty: 'medium' },
        hint: 'تُستخدم العبارة للأشياء التي نعتاد وجودها دون استغراب كالهواتف والأقمار الصناعية.',
        explanation: 'تعبير take for granted يعني تقبّل الشيء كجزء اعتيادي من الحياة (accept as part of life)، بينما affect = produce a change، وlaunch = send into space، وhost = provide a place for.',
        trap: 'فرّق بين معاني المفردات: establish = set up/start، بينما host = provide a place for.'
      },
      {
        q: 'Which milestone marked the start of the Communications Revolution on July 10, 1962?',
        options: [
          'Launching Sputnik 1 from Baikonur into orbit',
          'Launching Telstar satellite from Cape Canaveral',
          'Creating the Worldwide Web by Tim Berners-Lee',
          'Landing the Apollo 11 spacecraft on the moon'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 13, lesson: 'Unit 1: The Communications Revolution (p. 7)', period: 'period1', difficulty: 'medium' },
        hint: 'حدث الإطلاق من قاعدة كيب كانافيرال عام 1962.',
        explanation: 'أُطلق القمر الصناعي للاتصالات Telstar في 10 يوليو 1962، أما Sputnik 1 فكان في أكتوبر 1957، وأبولو 11 في يوليو 1969، والويب WWW عام 1990.',
        trap: 'فرّق بين Sputnik (سباق الفضاء 1957) وTelstar (ثورة الاتصالات 1962).'
      },
      {
        q: 'In everyday English conversation, what do "In fact / You see" and "to fit in" mean?',
        options: [
          '"In fact" introduces an unrelated topic; "fit in" means leave a group',
          '"In fact" expresses strong disagreement; "fit in" means travel abroad',
          '"In fact" adds clarifying info; "fit in" means be part of a group',
          '"In fact" asks for extra time; "fit in" means cancel an old plan'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 17, lesson: 'Unit 1: Conversation & Real Talk (p. 11)', period: 'period1', difficulty: 'medium' },
        hint: 'تُستخدم العبارة الأولى لتقديم معلومة توضيحية أو مفاجئة، والثانية للتعبير عن الاندماج الاجتماعي.',
        explanation: 'تُستخدم In fact / You see لإضافة معلومة قد تكون مفاجئة أو توضيحية، بينما By the way لفتح موضوع جديد، وfit in تعني الاندماج والانتماء للمجموعة.',
        trap: 'العبارة الخاصة بفتح موضوع جديد هي By the way وليس In fact.'
      },
      {
        q: 'According to Saudi Vision 2030 ("Progress towards the future"), what are its THREE main strategic themes?',
        options: [
          'Oil production, cultural heritage, and deep space exploration',
          'Ancient history, agricultural exports, and coastal fishing ports',
          'Digital access, sports stadiums, and high-speed transit lines',
          'A vibrant society, a thriving economy, and an ambitious nation'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 18, lesson: 'Unit 1: Reading — Vision 2030 (p. 12)', period: 'period1', difficulty: 'easy' },
        hint: 'تبدأ الركائز الثلاث بمجتمع حيوي واقتصاد مزدهر ووطن طموح.',
        explanation: 'تقوم رؤية المملكة 2030 على ثلاثة محاور رئيسية: مجتمع حيوي (vibrant society)، واقتصاد مزدهر (thriving economy)، ووطن طموح (ambitious nation).',
        trap: 'تأكّد من مطابقة المصطلحات الإنجليزية الثلاثة: vibrant / thriving / ambitious.'
      },
      {
        q: 'In formal English vocabulary (economic and governance contexts), what do "diversify" and "transparent" mean?',
        options: [
          'diversify = make more varied; transparent = open and honest',
          'diversify = reduce spending; transparent = private and restricted',
          'diversify = build factories; transparent = unclear and complex',
          'diversify = export goods; transparent = determined to succeed'
        ],
        answer: 0,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 19, lesson: 'Unit 1: Reading Vocabulary (p. 13)', period: 'period1', difficulty: 'hard' },
        hint: 'تُذكر الكلمتان في سياق تنويع مصادر الاقتصاد والشفافية الحكومية.',
        explanation: 'تعني كلمة diversify تنويع أو توسيع المجالات (make more varied)، وتعني transparent شفاف وصريح (open and honest)، بينما enterprises = businesses، وhub = center.',
        trap: 'انتبه: ambitious هي التي تعني determined to succeed وليس transparent.'
      }
    ]
  },
  {
    id: 'eng_p1_u1_grammar',
    subject: 'english',
    period: 'period1',
    title: 'Unit 1 (ص 8–17): القواعد (Tenses & Stative Verbs & Past)',
    questions: [
      {
        q: 'Choose the correct verb form for a permanent truth: "The moon _______ around the Earth."',
        options: [
          'is going',
          'has gone',
          'goes',
          'was go'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 14, lesson: 'Unit 1: Grammar — Simple Present vs. Present Progressive (p. 8)', period: 'period1', difficulty: 'easy' },
        hint: 'الحقائق العلمية الثابتة يُستخدم معها المضارع البسيط.',
        explanation: 'نستخدم Simple Present مع الحقائق العلمية والعادات الدائمة: The moon goes around the Earth.',
        trap: 'المضارع المستمر (is going) يُستخدم للأحداث المؤقتة أو الجارية الآن فقط.'
      },
      {
        q: 'Choose the correct option for a temporary situation: "Nasser _______ with his uncle until he can find his own place."',
        options: [
          'is living',
          'had lived',
          'was living',
          'has lived'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 14, lesson: 'Unit 1: Grammar (p. 8)', period: 'period1', difficulty: 'medium' },
        hint: 'وجود until يوضح أن الإقامة مؤقتة وليست دائمة.',
        explanation: 'تُستخدم صيغة المضارع المستمر (is living) للتعبير عن وضع مؤقت سيتغير قريباً.',
        trap: 'لو كان السكن دائماً بدون قيد مؤقت لاستخدمنا lives.'
      },
      {
        q: 'Which sentence is GRAMMATICALLY CORRECT regarding stative (non-action) verbs?',
        options: [
          'I am not understanding what he says right now.',
          'She is wanting a brand-new car this week.',
          'They are liking the modern art exhibit very much.',
          'I don\'t understand what he is saying.'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 14, lesson: 'Unit 1: Stative Verbs (pp. 8, 16)', period: 'period1', difficulty: 'medium' },
        hint: 'أفعال الشعور والإدراك مثل understand وwant وlike لا تأتي عادة في المستمر.',
        explanation: 'الأفعال التقريرية (Stative verbs) مثل understand, like, love, want, see, smell, taste, hear لا تُصاغ في الأزمنة المستمرة، لذا الصحيح: I don\'t understand.',
        trap: 'الخطأ الشائع إضافة -ing لفعل التقرير مثل am understanding أو is wanting.'
      },
      {
        q: 'Complete using Simple Past or Present Perfect: "NASA _______ many astronauts into space since 1969."',
        options: [
          'launched',
          'has launched',
          'was launching',
          'is launching'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 14, lesson: 'Unit 1: Simple Past vs. Present Perfect (p. 8)', period: 'period1', difficulty: 'medium' },
        hint: 'لاحظ وجود كلمة since 1969 التي تربط الماضي بالحاضر.',
        explanation: 'مع since التي تشير إلى استمرار الحدث أو تكراره من الماضي حتى الحاضر نستخدم المضارع التام (has launched)، بينما يُستخدم الماضي البسيط مع تاريخ منتهٍ مثل in 1969.',
        trap: 'إذا ذُكر in 1969 فقط نستخدم launched، أما مع since 1969 فنستخدم has launched.'
      },
      {
        q: 'Choose the correct combination of Past Progressive and Simple Past with "when": "Hans _______ to college when he _______ Saud."',
        options: [
          'walked / was seeing',
          'is walking / has seen',
          'was walking / saw',
          'walks / sees'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 22, lesson: 'Unit 1: Form, Meaning and Function (p. 16)', period: 'period1', difficulty: 'medium' },
        hint: 'الحدث الطويل المستمر يأتي في الماضي المستمر، والحدث المفاجئ بعد when في الماضي البسيط.',
        explanation: 'عند تقاطع حدثين في الماضي: الفعل المستمر (was walking) يُصاغ بالماضي المستمر، والفعل القاطع بعد when (saw) يأتي في الماضي البسيط (كما أن see فعل تقريري).',
        trap: 'فعل see لا يأتي غالباً في المستمر، كما أن الحدث القاطع بعد when يكون ماضياً بسيطاً.'
      },
      {
        q: 'Complete the Simple Past question and negative: "_______ they _______ the space exhibit yesterday? No, they _______."',
        options: [
          'Did / visit / didn\'t',
          'Did / visited / didn\'t',
          'Were / visit / weren\'t',
          'Do / visited / don\'t'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 22, lesson: 'Unit 1: Simple Past Questions (p. 16)', period: 'period1', difficulty: 'easy' },
        hint: 'بعد الفعل المساعد did يعود الفعل الرئيسي إلى مصدره بدون -ed.',
        explanation: 'في السؤال والنفي بالماضي البسيط مع Did / didn\'t يجب أن يكون الفعل الرئيسي في المصدر (base form): Did they visit...? No, they didn\'t.',
        trap: 'لا تضع visited أبداً بعد Did.'
      },
      {
        q: 'Which statement about English Capitalization rules and the history of the World Wide Web (WWW) is TRUE?',
        options: [
          'Capitalize the opening word of each paragraph; the WWW launched in 1969',
          'Capitalize days, months, and proper nouns; Berners-Lee created WWW in 1990',
          'Months stay lowercase unless starting a line; the Web started in 1969',
          'Days of the week stay lowercase; Tim Berners-Lee invented the telephone'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 20, lesson: 'Unit 1: Writing & Capitalization Rules (p. 14)', period: 'period1', difficulty: 'medium' },
        hint: 'تذكّر قاعدة الأحرف الكبيرة للشهور والأيام والأعلام وتاريخ إنشاء الويب عام 1990.',
        explanation: 'من قواعد الحرف الكبير في الإنجليزية: بداية الجملة، أسماء الأشخاص والأماكن والأنهار والجامعات، والأيام والشهور. كما أُنشئت شبكة الويب العالمية (WWW) عام 1990 على يد تيم بيرنرز-لي وروبرت كايو.',
        trap: 'عام 1969 هو سنة إرسال أول رسالة عبر الحاسوب في جامعة ستانفورد، أما شبكة الويب فكانت 1990.'
      }
    ]
  },
  {
    id: 'eng_p1_u2_vocab',
    subject: 'english',
    period: 'period1',
    title: 'Unit 2 (ص 20–33): Careers — المهن والمهارات والسيرة الذاتية',
    questions: [
      {
        q: 'Salim Saif is featured in a career profile about turning a childhood passion for cars into a real profession at General Motors. What is his actual job?',
        options: [
          'A professional Formula 1 race car test driver',
          'A food scientist creating frozen dairy flavors',
          'A TV news reporter covering auto shows yearly',
          'A car sculptor shaping clay models for General Motors'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 26, lesson: 'Unit 2: Listen and Discuss — Dream Jobs (p. 20)', period: 'period1', difficulty: 'easy' },
        hint: 'سالم سيف يصمم نماذج السيارات من الطين الصلصال.',
        explanation: 'سالم سيف يعمل نحات سيارات (car sculptor) لدى جنرال موتورز منذ تخرجه ويستخدم الطين الصلصال لتشكيل النماذج، وليس سائق سيارات.',
        trap: 'انتبه: سالم سيف لا يعمل سائق سيارات سباق ولا مراسلاً، بل يصمم النماذج الصلصالية للسيارات.'
      },
      {
        q: 'In career profiles of food scientist Matthew Duval and modern Animation Designers, which description accurately matches what each does?',
        options: [
          'Matthew tests yogurt mixes; animators work independently without project teams',
          'Matthew creates ice cream flavors at Tasty\'s; animators use CGI in teams',
          'Matthew repairs luxury watches; animators carve full-size clay car models',
          'Matthew designs clothing lines; animators write daily sports columns'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 26, lesson: 'Unit 2: Dream Jobs & Comprehension (pp. 20–21)', period: 'period1', difficulty: 'medium' },
        hint: 'تذكّر الفرق بين الآيس كريم والزبادي، والعمل الجماعي في التصميم.',
        explanation: 'ماثيو دوفال عالم أغذية يبتكر نكهات الآيس كريم (لا الزبادي) منذ 3 سنوات مع أبحاث السوق، ومصممو الرسوم المتحركة يستخدمون CGI ويعملون ضمن فرق بمهارات تواصل عالية.',
        trap: 'مصممو الرسوم لا يعملون بمفردهم بل يحتاجون للعمل الجماعي والتواصل.'
      },
      {
        q: 'Which set of traits belongs to the top professional qualities employers look for in job candidates?',
        options: [
          'Communication skills, Honesty, Teamwork, and Time management',
          'Avoiding team meetings, delaying tasks, and skipping computer use',
          'Working outdoors year-round and memorizing regional slang terms',
          'Speeding on highways, tailgating cars, and switching hobbies often'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 27, lesson: 'Unit 2: Employer Qualities (p. 21)', period: 'period1', difficulty: 'easy' },
        hint: 'تشمل القائمة 12 صفة مهنية مطلوبة في سوق العمل.',
        explanation: 'من أبرز الصفات الـ 12 التي يبحث عنها أصحاب العمل: مهارات التواصل، الأمانة والنزاهة، العمل الجماعي، المرونة والتكيف، وإدارة الوقت وحل المشكلات.',
        trap: 'المهارات المطلوبة في العمل تشمل التحليل والمهارات الحاسوبية والمبادرة.'
      },
      {
        q: 'In everyday English idioms, what do "bored to death" and "to talk someone out of it" mean?',
        options: [
          '"bored to death" = eager to start; "talk out of it" = urge someone to sign',
          '"bored to death" = physically tired; "talk out of it" = praise a choice',
          '"bored to death" = very bored; "talk out of it" = persuade not to do it',
          '"bored to death" = upset at work; "talk out of it" = quit without warning'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 31, lesson: 'Unit 2: Conversation & Real Talk (p. 25)', period: 'period1', difficulty: 'medium' },
        hint: 'تدل العبارة الأولى على الملل الشديد، والثانية على إقناع شخص بالتراجع عن فكرة أو قرار.',
        explanation: 'تعبير bored to death يعني في قمة الملل، وتعبير talk someone out of it يعني إقناع شخص بالعدول عن فكرة، بينما day in and day out تعني التكرار يومياً بنفس النمط.',
        trap: 'talk someone out of it تعني صرف نظره عن الفكرة لا إقناعه بالتمسك بها.'
      },
      {
        q: 'In a career-portal listing of summer student internships (covering London journalism, Riyadh engineering, animation design, and a Pompeii & Vesuvius excavation), which internship is UNPAID and provides lodging and meals instead of wages?',
        options: [
          'Media Intern at an international daily newspaper in central London',
          'Environmental Engineering Intern working on projects in Riyadh',
          'Animation Designer Assistant at General Motors studio headquarters',
          'Archaeological Intern in Pompeii and Vesuvius for 3 months'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 32, lesson: 'Unit 2: Reading — JobPool (p. 26)', period: 'period1', difficulty: 'medium' },
        hint: 'التدريب في موقع أثري بإيطاليا مدته ثلاثة أشهر بدون أجر لكن مع سكن وطعام.',
        explanation: 'في إعلانات التدريب التعاوني (JobPool): تدريب الآثار (Archaeological Interns) في بومبي وفيزوف غير مدفوع الأجر لمدة 3 أشهر مع توفير السكن والوجبات، بينما تدريب الإعلام في لندن مدفوع الأجر، وتدريب الهندسة البيئية بالرياض يتطلب قراءة المخططات وتحمّل حرارة 40°م.',
        trap: 'انتبه: التدريب الإعلامي Paid أما التدريب الأثري Unpaid.'
      },
      {
        q: 'Read this summary of Carl Barthes\' résumé: "Media Studies major at Center University; radio host and School Days webmaster; proficient in graphic design software and fluent in Spanish; won a writing award for a feature article published in his town\'s community newspaper." Which statement is TRUE?',
        options: [
          'He graduated from Riyadh University and speaks fluent French daily',
          'He studies Media Studies, speaks Spanish, and wrote for local press',
          'His winning feature article appeared in the national daily newspaper',
          'He focuses on print layouts without computer or graphic software skills'
        ],
        answer: 1,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 33, lesson: 'Unit 2: Carl Barthes Résumé (p. 27)', period: 'period1', difficulty: 'hard' },
        hint: 'دقّق في نوع الصحيفة التي نُشر فيها مقاله (محلية أم وطنية) ولغته الثانية.',
        explanation: 'بحسب السيرة الذاتية لكارل بارثز: يدرس دراسات الإعلام في Center University، وأذاع بالراديو وأدار موقع School Days، ونُشر مقاله في الصحافة المحلية (local press) لا الوطنية، ويتقن الإسبانية ومهارات التصميم الجرافيكي.',
        trap: 'القول بأنه نشر في الصحافة الوطنية (national press) غير صحيح، بل نُشر مقاله في الصحافة المحلية (local press).'
      }
    ]
  },
  {
    id: 'eng_p1_u2_grammar',
    subject: 'english',
    period: 'period1',
    title: 'Unit 2 (ص 22–31): القواعد (Perfect Progressive & Prepositions & Relatives)',
    questions: [
      {
        q: 'Choose the correct tense: "Hanan _______ for two hours, and she _______ 30 pages so far."',
        options: [
          'has been reading / has read',
          'has read / has been reading',
          'is reading / has been reading',
          'was reading / had been reading'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 28, lesson: 'Unit 2: Present Perfect Progressive vs. Simple (p. 22)', period: 'period1', difficulty: 'medium' },
        hint: 'نستخدم المضارع التام المستمر مع مدة الاستمرار (for two hours)، والمضارع التام البسيط مع الكمية المنجزة (30 pages).',
        explanation: 'المضارع التام المستمر (has been reading) يركز على مدة الفعل المستمر (How long / for two hours)، أما المضارع التام البسيط (has read) فيركز على العدد أو الإنجاز (How many / 30 pages).',
        trap: 'لا تضع العدد المنجز مع المستمر (لا نقول has been reading 30 pages).'
      },
      {
        q: 'Which question correctly asks about DURATION of an ongoing activity?',
        options: [
          'How many have you been working at the bank?',
          'How long are you working at the bank since?',
          'How long have you been working at the bank?',
          'How often have you been working at the bank?'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 28, lesson: 'Unit 2: How long vs. How many (p. 22)', period: 'period1', difficulty: 'easy' },
        hint: 'للسؤال عن المدة الزمنية نستخدم How long.',
        explanation: 'نستخدم How long مع المضارع التام المستمر للسؤال عن المدة (والإجابة تكون بـ since أو for)، بينما نستخدم How many للسؤال عن العدد.',
        trap: 'لا تُستخدم How many مع زمن العمل المستمر.'
      },
      {
        q: 'Complete with the correct gerund phrase: "Fahad is good at _______ computers, and he is interested in _______ outdoors."',
        options: [
          'use / working',
          'to use / to work',
          'used / worked',
          'using / working'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 29, lesson: 'Unit 2: Good at / Interested in + Gerund (p. 23)', period: 'period1', difficulty: 'easy' },
        hint: 'حروف الجر مثل at وin يتبعها اسم الفعل (Verb + -ing).',
        explanation: 'بعد تعبيري good at وinterested in يأتي دائماً مصدر مضاف إليه -ing (gerund): good at using / interested in working.',
        trap: 'لا تستخدم المصدر بعد to أو الفعل المجرد بعد حرف الجر.'
      },
      {
        q: 'Which sentence uses ALL three time prepositions (at, in, on) CORRECTLY?',
        options: [
          'He starts work on eight o\'clock at the morning in weekdays.',
          'He starts work at eight o\'clock in the morning on weekdays.',
          'He starts work in eight o\'clock on the morning at weekdays.',
          'He starts work at the afternoon in noon on every single night.'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 36, lesson: 'Unit 2: Prepositions of Time (p. 30)', period: 'period1', difficulty: 'medium' },
        hint: 'تذكّر: at للساعات وnoon/night، وin لأجزاء اليوم مثل morning، وon للأيام مثل weekdays.',
        explanation: 'قاعدة حروف الجر الزمنية: at تأتي مع الساعات وnoon/midnight/night، وin مع the morning/the afternoon/the evening، وon مع الأيام (Thursday, weekdays, weekends).',
        trap: 'رغم أن in تأتي مع the morning، نستخدم on مع Saturday morning لوجود اسم اليوم.'
      },
      {
        q: 'Choose the right Relative Pronoun: "A graphic designer is someone _______ creates visual layouts, while CGI is technology _______ brings animations to life."',
        options: [
          'which / who',
          'where / who',
          'who / which',
          'whose / whom'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 36, lesson: 'Unit 2: Relative Pronouns (p. 30)', period: 'period1', difficulty: 'easy' },
        hint: 'للعاقل نستخدم who/that، ولغير العاقل والأشياء نستخدم which/that.',
        explanation: 'تُستخدم who أو that للإشارة إلى الأشخاص (someone who...)، وتُستخدم which أو that للأشياء والأفكار والتقنيات (technology which...).',
        trap: 'لا تستخدم which أبداً للإشارة إلى الأشخاص.'
      },
      {
        q: 'Complete the simultaneous past actions sentence with "while": "It _______ heavily while Yahya _______ his car."',
        options: [
          'was raining / was washing',
          'rained / were washing',
          'is raining / has washed',
          'had rained / was washing'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 37, lesson: 'Unit 2: Past Progressive with while (p. 31)', period: 'period1', difficulty: 'medium' },
        hint: 'عند حدوث فعلين مستمرين في الوقت نفسه بالماضي يُستخدم الماضي المستمر لكليهما.',
        explanation: 'نستخدم Past Progressive + while + Past Progressive للتعبير عن حدثين استمرا معاً في الماضي: It was raining while Yahya was washing...',
        trap: 'انتبه لعدم مزج المضارع مع الماضي المستمر في الجملة نفسها.'
      },
      {
        q: 'In English pronunciation, which word ends with the nasal sound /ŋ/ (as in "reading")?',
        options: [
          'motivation',
          'inspiration',
          'manager',
          'working'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 30, lesson: 'Unit 2: Pronunciation /m/, /n/, /ŋ/ (p. 24)', period: 'period1', difficulty: 'easy' },
        hint: 'الصوت /ŋ/ يظهر في نهاية صيغة -ing.',
        explanation: 'في نطق الأصوات الأنفية: الصوت /m/ مثل motivation وmodel، والصوت /n/ مثل inspiration وplan، أما الصوت /ŋ/ ففي نهاية الكلمات المنتهية بـ -ng مثل reading وworking.',
        trap: 'كلمة inspiration تنتهي بصوت /n/ وليس /ŋ/.'
      }
    ]
  },
  {
    id: 'eng_p1_u3_vocab',
    subject: 'english',
    period: 'period1',
    title: 'Unit 3 (ص 34–47): What Will Be, Will Be — التوقعات وكبسولة الزمن',
    questions: [
      {
        q: 'Why is 19th-century French science-fiction writer Jules Verne often described as a "visionary"?',
        options: [
          'He constructed the first hybrid flying vehicle in Oklahoma',
          'He imagined moon rockets, submarines, and global communications',
          'He predicted that fast-food chains would not become popular',
          'He engineered the earliest touchscreen smartphone in 1990'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 40, lesson: 'Unit 3: Listen and Discuss — Vision of the Future (p. 34)', period: 'period1', difficulty: 'easy' },
        hint: 'رواياته تضمنت رحلة إلى القمر و20 ألف فرسخ تحت البحر وباريس في القرن العشرين.',
        explanation: 'تنبأ جول فيرن في أواخر القرن التاسع عشر بصواريخ الفضاء والغواصات وناطحات السحاب والقطارات السريعة وشبكة اتصالات عالمية، لذا وُصف بصاحب الرؤية (visionary).',
        trap: 'مقولة أن مطاعم الوجبات السريعة لن تنجح وردت في تنبؤات عام 1955 وليس عند جول فيرن.'
      },
      {
        q: 'Which prediction published in 1955 about life fifty years later turned out to be COMPLETELY WRONG?',
        options: [
          'The purchasing power of the dollar would drop sharply over decades',
          'Professional baseball player salaries would rise considerably',
          'Average prices of haircuts and daily services would increase',
          '"Fast food restaurants won\'t catch on."'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 41, lesson: 'Unit 3: Predictions of 1955 (p. 35)', period: 'period1', difficulty: 'easy' },
        hint: 'تذكّر ما حدث لانتشار مطاعم الوجبات السريعة حول العالم.',
        explanation: 'من أشهر التنبؤات الخاطئة عام 1955 عبارة "Fast food restaurants won\'t catch on"، بينما انتشرت المطاعم السريعة عالمياً، كما ارتفع سعر قصة الشعر من 50 سنتاً إلى قرابة 28 دولاراً.',
        trap: 'العبارة الإنجليزية catch on تعني ينتشر ويحظى بشعبية.'
      },
      {
        q: 'In modern smart-home technology, which set of features characterizes an "intelligent home"?',
        options: [
          'Manual coal furnaces and candle-lit wooden hallways throughout',
          'Underground concrete vaults storing vintage automobiles safely',
          'Fingerprint entry, climate control, and cooking/cleaning robots',
          'Analog radio receivers operating without automated home sensors'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 45, lesson: 'Unit 3: Conversation — Intelligent Homes (p. 39)', period: 'period1', difficulty: 'easy' },
        hint: 'تذكّر ميزة فتح الباب بالبصمة والاتصال بالثلاجة من المتجر.',
        explanation: 'يشمل البيت الذكي (intelligent home) فتح الباب ببصمة الإصبع، ضبط الإضاءة والمناخ والصوت تلقائياً، التحقق من الثلاجة عن بُعد، وروبوتات التنظيف والطبخ.',
        trap: 'عبارة No kidding? في المحادثة تعني التعبير عن الدهشة السارة، وCertainly للرد بنعم.'
      },
      {
        q: 'What was famously sealed inside the Tulsa, Oklahoma Time Capsule in June 1957 to be opened 50 years later?',
        options: [
          'A gold-and-white Plymouth Belvedere and 5 gallons of gas in a vault',
          'An ancient Egyptian funerary boat crafted from cedar wood planks',
          'Thirty pieces of 12th-century glazed Korean ceramic pottery',
          'An experimental photovoltaic solar cell constructed back in 1930'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 46, lesson: 'Unit 3: Reading — The Tulsa Time Capsule (p. 40)', period: 'period1', difficulty: 'medium' },
        hint: 'كانت المسابقة لتخمين عدد سكان تولسا عام 2007، ودفنوا وقوداً مع السيارة.',
        explanation: 'في يونيو 1957 دفنت مدينة تولسا سيارة بليموث بيلفيدير جديدة مع 5 جالونات بنزين (تحسباً لانقراض محرك الاحتراق) داخل قبو خرساني لمدة 50 عاماً حتى يونيو 2007.',
        trap: 'الأواني الفخارية الكورية من القرن 12 تعود إلى إرث ثقافي آسيوي، وليست في كبسولة تولسا.'
      },
      {
        q: 'What happened when the 1957 Tulsa, Oklahoma concrete time capsule was finally unsealed on June 13, 2007?',
        options: [
          'The engine started right away and the chrome body showed zero rust',
          'Moisture rusted the car and handbag, while the flag and maps survived',
          'Every contestant from 1957 had passed away before the 2007 opening',
          'The microfilm stayed intact while the city flag burned inside the vault'
        ],
        answer: 1,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 47, lesson: 'Unit 3: Reading — The Tulsa Time Capsule (p. 41)', period: 'period1', difficulty: 'hard' },
        hint: 'تسرّبت الرطوبة إلى القبو الخرساني، لكن بعض المقتنيات نجت.',
        explanation: 'للأسف تسللت المياه للقبو فأصيبت السيارة بالصدأ وتلفَت حقيبة اليد والميكروفيلم، بينما نجا العلم والخرائط الجوية، وكان تيدي باكستر وجين مكدانيل لا يزالان على قيد الحياة.',
        trap: 'انتبه: تيدي باكستر (كان عمره 6 سنوات عام 1957) وجين مكدانيل كانا على قيد الحياة عام 2007.'
      },
      {
        q: 'Match the meanings of these three English words: "obsolete", "vault", and "to withstand".',
        options: [
          'obsolete = modern; vault = garage door; withstand = break down easily',
          'obsolete = pricey; vault = small hairpin; withstand = gather together',
          'obsolete = hidden; vault = deep river; withstand = witness an event',
          'obsolete = outdated; vault = a safe; withstand = resist or survive'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 47, lesson: 'Unit 3: Reading Vocabulary (p. 41)', period: 'period1', difficulty: 'medium' },
        hint: 'أُرفق البنزين بالسيارة خشية أن تصبح محركات البنزين obsolete بعد 50 عاماً.',
        explanation: 'معاني المفردات: obsolete = outdated (قديم عفا عليه الزمن)، vault = a safe (خزنة/قبو محصن)، to withstand = to resist or survive، وbobby pin = hairpin، وto gather = come together.',
        trap: 'to witness تعني يشاهد الحدث (to see an event) وليس المقاومة.'
      }
    ]
  },
  {
    id: 'eng_p1_u3_grammar',
    subject: 'english',
    period: 'period1',
    title: 'Unit 3 & Exp p. 48: المستقبل (Will / Going to / Tag Questions)',
    questions: [
      {
        q: 'Choose the right future form for a SPONTANEOUS offer/decision at the moment of speaking: "There\'s no milk left." — "Really? I _______ some on my way home."',
        options: [
          '\'ll get',
          '\'m going to get',
          'am getting',
          'was getting'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 42, lesson: 'Unit 3: Grammar — Will vs. Be Going To (p. 36)', period: 'period1', difficulty: 'easy' },
        hint: 'القرار الفوري والعرض اللحظي يُستخدم معهما will.',
        explanation: 'نستخدم will (\'ll) للقرارات اللحظية المفاجئة والوعود والعروض والتوقعات غير المؤكدة (مع maybe/probably)، بينما تُستخدم be going to للخطط المسبقة.',
        trap: 'لا تستخدم be going to للقرار الذي اتخذته للتو أثناء الكلام.'
      },
      {
        q: 'Complete the planned future sentence: "We already bought our tickets; we _______ a month in Abha this summer."',
        options: [
          'will be spent',
          'are going to spend',
          'spend probably',
          'would have spent'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 42, lesson: 'Unit 3: Be Going To for Plans (p. 36)', period: 'period1', difficulty: 'easy' },
        hint: 'وجود التذاكر المشتراة مسبقاً يدل على خطة وقرار مسبق.',
        explanation: 'بما أن السفر مُخطط له ومقرر سلفاً، نستخدم be going to + base verb: are going to spend.',
        trap: 'احذر نسيان الفعل المساعد are قبل going to.'
      },
      {
        q: 'Complete with the Future Progressive: "By the year 3000, people _______ in smart underwater cities."',
        options: [
          'will living',
          'are been living',
          'will be living',
          'will be live'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 42, lesson: 'Unit 3: Future Progressive (p. 36)', period: 'period1', difficulty: 'medium' },
        hint: 'تركيب المستقبل المستمر: will be + V-ing.',
        explanation: 'يُستخدم Future Progressive (will be + V-ing أو be going to be + V-ing) للتعبير عن حدث سيكون مستمراً في وقت محدد بالمستقبل: will be living.',
        trap: 'لا تحذف be أبداً في will be living ولا تنسَ -ing.'
      },
      {
        q: 'Which Tag Question is GRAMMATICALLY CORRECT?',
        options: [
          'Global warming will melt the Arctic glaciers, will it?',
          'People won\'t colonize Mars next year, won\'t they?',
          'It usually snows heavily in winter, isn\'t it?',
          'Global warming will melt the glaciers, won\'t it?'
        ],
        answer: 3,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 51, lesson: 'Unit 3: Tag Questions (p. 45)', period: 'period1', difficulty: 'hard' },
        hint: 'الجملة المثبتة يتبعها سؤال ذيلي منفي، والمنفية يتبعها مثبت، مع نفس الفعل المساعد.',
        explanation: 'قاعدة الأسئلة الذيلية (Tag Questions): الجملة المثبتة تأخذ ذيلاً منفياً والعكس، ومع will نستخدم won\'t it، ومع المضارع البسيط للفعل العادي (snows) نستخدم doesn\'t it وليس isn\'t it.',
        trap: 'أشهر فخ: استخدام isn\'t it مع فعل عادي مثل snows؛ الصواب doesn\'t it.'
      },
      {
        q: 'Choose the correct Suggestion structures: "_______ go to the science museum! Or how about _______ the planetarium?"',
        options: [
          'Let\'s / visiting',
          'Let\'s / visit',
          'Why don\'t / visiting',
          'How about / to visit'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 50, lesson: 'Unit 3: Making Suggestions (p. 44)', period: 'period1', difficulty: 'medium' },
        hint: 'بعد Let\'s وWhy don\'t we يأتي المصدر المجرد، وبعد How about يأتي V-ing.',
        explanation: 'في صيغ الاقتراح: Let\'s + base verb (Let\'s go)، وWhy don\'t we/you + base verb، أما How about فيتبعها دائماً gerund (-ing): How about visiting.',
        trap: 'لا تضع المصدر المجرد بعد How about.'
      },
      {
        q: 'Which sentence uses the Present Progressive for a scheduled future arrangement?',
        options: [
          'When do they fly usually each week?',
          'They will probably flew there tonight.',
          'When are they flying to Dubai tonight?',
          'Are they fly to Dubai tomorrow morning?'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 50, lesson: 'Unit 3: Present Progressive for Future (p. 44)', period: 'period1', difficulty: 'medium' },
        hint: 'مع وجود ظرف زمني مستقبلي مثل tonight أو tomorrow، يعبر المضارع المستمر عن موعد مرتب.',
        explanation: 'نستخدم المضارع المستمر (are flying) للتعبير عن خطط وترتيبات مستقبلية مؤكدة مع ظرف زمني مثل tonight أو tomorrow أو next week.',
        trap: 'السؤال الثاني يفتقر إلى إشارة مستقبلية ويعبر عن عادة، بينما الرابع يفتقد -ing.'
      },
      {
        q: 'Complete using the right Present Perfect tenses: "The friends _______ the living room all morning, but they _______ only one wall so far."',
        options: [
          'have painted / have been finishing it',
          'have been painting / have finished',
          'were painting / are finishing now',
          'have been painting / finished yet'
        ],
        answer: 1,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 54, lesson: 'Expansion Units 1–3: Language Review (p. 48)', period: 'period1', difficulty: 'hard' },
        hint: 'فرّق بين استمرار العمل طوال الصباح (all morning) وكمية المنجز حتى الآن (only one wall so far).',
        explanation: 'استمرار الدهان طوال الصباح يُعبّر عنه بالمضارع التام المستمر (have been painting)، أما الكمية المكتملة (جدار واحد) فبالمضارع التام البسيط (have finished).',
        trap: 'تذكّر: الكمية المحددة (one wall) تأتي دائماً مع المضارع التام البسيط.'
      }
    ]
  },

  // ======================== PERIOD 2 (Book pp. 54 - 96) ========================
  {
    id: 'eng_p2_u4_vocab',
    subject: 'english',
    period: 'period2',
    title: 'Unit 4 (ص 54–67): The Art of Advertising — المنتجات والاختراعات',
    questions: [
      {
        q: 'What makes the luxury Dutch-designed "Henk" suitcase unique among travel products?',
        options: [
          'A vintage Italian city car powered by a 13-horsepower engine in 1957',
          'A cardboard credit card created for restaurant dining in NY in 1950',
          'Ebony/leather suitcase with titanium wheels and remote lock ($20k–$40k)',
          'A flying bedside alarm clock designed to run purely on solar batteries'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 60, lesson: 'Unit 4: Listen and Discuss — The Henk Suitcase (p. 54)', period: 'period2', difficulty: 'easy' },
        hint: 'تُعد أغلى حقيبة سفر في العالم لخفة جرّها (تبدو وكأنها تزن أقل من 25 غرام).',
        explanation: 'حقيبة Henk صممها هولنديون خلال 10 سنوات من خشب الأبنوس أو الجلد الإيطالي وعجلات التيتانيوم وقفل بالتحكم عن بُعد ويتراوح سعرها بين 20 و40 ألف دولار.',
        trap: 'سيارة FIAT 500 هي الإيطالية من عام 1957 بسرعة 85 كم/ساعة.'
      },
      {
        q: 'According to the historical timeline of the bicycle, how did its key features evolve from the 1790s to 1839?',
        options: [
          '1790s France (no pedals) -> 1817 Germany (steerable wheel) -> 1839 Scotland (pedals)',
          '1839 Germany (wooden frame, no pedals) -> 1950 France (inflatable rubber tires)',
          '1790s Scotland (rear-wheel pedals) -> 1817 Italy (early compact FIAT motor)',
          '1957 England (remote-controlled wheels) -> 1973 USA (wireless brake sensors)'
        ],
        answer: 0,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 61, lesson: 'Unit 4: History of the Bicycle (p. 55)', period: 'period2', difficulty: 'hard' },
        hint: 'فرنسا أولاً بدون دواسات، ثم ألمانيا بمقود، ثم إسكتلندا بالدواسات.',
        explanation: 'مرت الدراجة بثلاث محطات: 1790s في فرنسا (خشبية بدون دواسات)، 1817 في ألمانيا (أضاف البارون كارل فون درايس مقوداً للعجلة الأمامية)، 1839 في إسكتلندا (أضاف كيركباتريك ماكميلان الدواسات).',
        trap: 'لا تخلط بين مبتكر المقود الألماني (1817) ومبتكر الدواسات الإسكتلندي (1839).'
      },
      {
        q: 'In the history of Islamic scientific inventions, which Muslim scholar is credited with the "camera obscura" and which with pioneering "surgical instruments"?',
        options: [
          'Camera obscura: Al-Zahrawi; Surgical instruments (10th c.): Ibn Sina',
          'Camera obscura: Isaac Newton; Surgical instruments: Hassan Al-Sabbah',
          'Camera obscura: Alexander Bell; Surgical instruments: Marie Curie',
          'Camera obscura: Ibn Al Haytham; Surgical instruments: Al-Zahrawi'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 64, lesson: 'Unit 4: Language in Context Quiz (p. 58)', period: 'period2', difficulty: 'medium' },
        hint: 'ابن الهيثم في البصريات والكاميرا المظلمة، والزهراوي في الجراحة.',
        explanation: 'من أبرز إسهامات العلماء والمخترعين: ابن الهيثم (camera obscura)، الزهراوي (أدوات الجراحة بالقرن العاشر)، ابن سيناء (كتاب الشفاء والقانون في الطب)، حسن كامل الصباح (الخلية الشمسية 1930)، ولاديسلاس بيرو (قلم الحبر الجاف).',
        trap: 'انتبه: ابن سيناء اشتهر بكتابي الشفاء والقانون، أما أدوات الجراحة فللزهراوي.'
      },
      {
        q: 'In informal English conversation, what does a speaker mean when asking a friend "What are you up to?"',
        options: [
          'How tall have you grown?',
          'What are you doing now?',
          'Where did you buy that bag?',
          'How much money do you earn?'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 65, lesson: 'Unit 4: Conversation & Real Talk (p. 59)', period: 'period2', difficulty: 'easy' },
        hint: 'سؤال شائع عند رؤية صديق منشغلاً بشيء مثل ساعة المنبه الطائرة.',
        explanation: 'عبارة What are you up to? في المحادثة تعني: ماذا تفعل الآن؟ (What are you doing now?)، بينما What on earth...? للتعبير عن الدهشة في السؤال.',
        trap: 'لا تترجم up حرفياً بمعنى "فوق".'
      },
      {
        q: 'How did Frank McNamara originate the first Diner\'s Club charge card in 1949–1950?',
        options: [
          'In 1984 Western Airlines issued plastic reward tokens for flight crews',
          'In 1962 a national toy maker opened savings accounts for young kids',
          'In 1949 McNamara forgot his wallet in NY and made a cardboard card in 1950',
          'In 1955 paper bank checks were discontinued across major U.S. cities'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 66, lesson: 'Unit 4: Reading — The World of Plastic (p. 60)', period: 'period2', difficulty: 'easy' },
        hint: 'حدثت القصة بعد نسيان فرانك ماكنمارا لمحفظته في مطعم بنيويورك.',
        explanation: 'نسي فرانك ماكنمارا محفظته في عشاء عمل عام 1949، وعاد عام 1950 ببطاقة كرتون صغيرة باسم Diner\'s Club ("العشاء الأول") لتتحول عام 1952 لأول بطاقة ائتمان دولية.',
        trap: 'عام 1955 اعتمدتها Western Airlines، وعام 1984 بدأ أول برنامج مكافآت.'
      },
      {
        q: 'What do the English terms "inconceivable", "status symbol", and "revolutionize" mean?',
        options: [
          'inconceivable = impossible to imagine; status symbol = social sign; revolutionize = greatly change',
          'inconceivable = easy to accept; status symbol = free discount coupon; revolutionize = repeat slowly',
          'inconceivable = fairly affordable; status symbol = local franchise branch; revolutionize = cancel out',
          'inconceivable = molded plastic; status symbol = vintage leather wallet; revolutionize = tally bills'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 67, lesson: 'Unit 4: Reading Vocabulary (p. 61)', period: 'period2', difficulty: 'medium' },
        hint: 'البادئة in- أو im- تعني النفي (not)، مثل inconceivable وimpractical.',
        explanation: 'معاني المفردات: inconceivable = impossible to imagine، impractical = not convenient، limited = kept within a boundary، status symbol = sign of high social standing، cash in = make money from، franchise = branch of a company، revolutionize = greatly change.',
        trap: 'branch of a company هي franchise وليس status symbol.'
      },
      {
        q: 'In the history of mobile telecommunications, who demonstrated the first portable handheld cell phone in 1973?',
        options: [
          'Michael Faraday, physicist',
          'Dr. Martin Cooper',
          'Dr. Mahlon Loomis, dentist',
          'Alexander Graham Bell'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 68, lesson: 'Unit 4: Writing — The Cell Phone (p. 62)', period: 'period2', difficulty: 'medium' },
        hint: 'استكمل أبحاث فاراداي (1843) ولوميس (1865) وسبّق التجارب العامة في شيكاغو (1977).',
        explanation: 'في تاريخ تطوير الهاتف الخلوي: بدأ فاراداي عام 1843 بدراسة الكهرباء في الفضاء، ولوميس عام 1865 بالاتصال اللاسلكي عبر الغلاف الجوي، ثم عرض د. مارتن كوبر أول هاتف خلوي محمول عام 1973.',
        trap: 'بل اخترع الهاتف السلكي عام 1876، وليس الخلوي المحمول عام 1973.'
      }
    ]
  },
  {
    id: 'eng_p2_u4_grammar',
    subject: 'english',
    period: 'period2',
    title: 'Unit 4 (ص 56–65): القواعد (Passive & Comparatives & Possessives)',
    questions: [
      {
        q: 'Change to Passive Voice (Simple Past): "Baron Karl von Drais introduced a steerable front wheel in 1817."',
        options: [
          'A steerable front wheel is introduced by Baron Karl von Drais in 1817.',
          'A steerable front wheel has been introduce by Baron von Drais in 1817.',
          'Baron Karl von Drais was introduced a steerable front wheel back in 1817.',
          'A steerable front wheel was introduced by Baron Karl von Drais in 1817.'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 62, lesson: 'Unit 4: Grammar — Passive Voice (p. 56)', period: 'period2', difficulty: 'easy' },
        hint: 'المبني للمجهول في الماضي البسيط يتكون من was/were + التصريف الثالث.',
        explanation: 'لتحويل الجملة إلى Passive في الماضي البسيط نبدأ بالمفعول (A steerable front wheel) ثم was + past participle (introduced) ثم by + الفاعل.',
        trap: 'انتبه لزمن الجملة (1817 = ماضٍ بسيط): نستخدم was وليس is.'
      },
      {
        q: 'Choose the correct Present Perfect & Future Passive forms: "Credit cards _______ since 1950, and even smarter cards _______ next decade."',
        options: [
          'has been using / will produce',
          'have been used / will be produced',
          'were used / are produced next year',
          'have used / will be produce soon'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 62, lesson: 'Unit 4: Passive Voice Tenses (p. 56)', period: 'period2', difficulty: 'medium' },
        hint: 'المضارع التام للمجهول: have/has + been + V3؛ والمستقبل للمجهول: will be + V3.',
        explanation: 'بما أن الفاعل النحوي غير عاقل (cards) يتلقى الفعل: have been used للمضارع التام، وwill be produced للمستقبل المبني للمجهول.',
        trap: 'لا تنسَ been في المضارع التام المجهول وbe + V3 مع will.'
      },
      {
        q: 'Complete the comparison sentence: "The Henk suitcase is _______ than an ordinary bag, and it is _______ suitcase in the world."',
        options: [
          'more expensive / the most expensive',
          'expensiver / the expensivest',
          'most expensive / more expensive',
          'as expensive / the more expensive'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 62, lesson: 'Unit 4: Comparatives & Superlatives (p. 56)', period: 'period2', difficulty: 'easy' },
        hint: 'الصفة الطويلة (expensive) تأخذ more للمقارنة وthe most للتفضيل.',
        explanation: 'مع الصفات الطويلة: more + adj + than للمقارنة، وthe most + adj للتفضيل المطلق: more expensive than / the most expensive.',
        trap: 'لا نضيف -er أو -est للصفات الطويلة متعددة المقاطع.'
      },
      {
        q: 'Choose the correct "as ... as" structure showing difference: "A regular bike is _______ a fold-up bike for carrying on a bus."',
        options: [
          'not as more portable as',
          'as not portable than',
          'not as portable as',
          'less portable as well as'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 62, lesson: 'Unit 4: As + adj + as (p. 56)', period: 'period2', difficulty: 'medium' },
        hint: 'تُوضع الصفة الأساسية بدون أي زيادة بين as ... as.',
        explanation: 'للتعبير عن التساوي أو عدمه نستخدم (not) as + الصفة المجردة + as: not as portable as.',
        trap: 'يُمنع وضع than أو more داخل تركيب as ... as.'
      },
      {
        q: 'Complete with the right Sense Verb phrase: "This perfume _______ fresh roses, and his voice _______ a radio announcer!"',
        options: [
          'sounds / tastes like',
          'looks like / smells',
          'tastes / hears like',
          'smells like / sounds like'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 63, lesson: 'Unit 4: Verbs Look, Smell, Sound, Taste + Like + Noun (p. 57)', period: 'period2', difficulty: 'easy' },
        hint: 'بعد أفعال الحواس نضع like إذا تبعها اسم.',
        explanation: 'أفعال الحواس (look, smell, sound, taste) تتبعها كلمة like قبل الاسم: smells like fresh roses / sounds like a radio announcer.',
        trap: 'نحذف like فقط إذا جاءت بعد فعل الحواس صفة مجردة بدون اسم (مثل It smells good).'
      },
      {
        q: 'Choose the correct Possessive Adjective vs. Possessive Pronoun: "Whose leather suitcase is this? It\'s _______ suitcase; yes, it\'s _______!"',
        options: [
          'mine / my',
          'my / mine',
          'yours / my',
          'our / ours'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 71, lesson: 'Unit 4: Possessive Adjectives & Pronouns (p. 65)', period: 'period2', difficulty: 'easy' },
        hint: 'صفة الملكية تسبق الاسم، أما ضمير الملكية فيأتي وحده في نهاية الجملة.',
        explanation: 'صفات الملكية (my, your, his, her, our, their) تحتاج اسماً بعدها (my suitcase)، بينما ضمائر الملكية (mine, yours, his, hers, ours, theirs) تأتي مستقلة بدون اسم.',
        trap: 'لا تضع اسماً بعد mine أو theirs.'
      },
      {
        q: 'Choose the right Demonstrative, Article, and "one/ones": "Look at _______ compact car over there! I prefer the red _______ rather than the blue ones."',
        options: [
          'those / ones',
          'these / one',
          'that / one',
          'this / ones'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 70, lesson: 'Unit 4: Demonstratives & One/Ones (pp. 64–65)', period: 'period2', difficulty: 'medium' },
        hint: 'عبارة over there تشير للبعيد، وكلمة car مفردة.',
        explanation: 'للمفرد البعيد نستخدم that (over there)، وللإشارة إلى اسم مفرد مسبوق بصفة نستخدم one (the red one)، أما للجمع فـ ones (the blue ones).',
        trap: 'this/these للقريب، بينما that/those للبعيد؛ لاحظ أيضاً the blue ones للجمع.'
      },
      {
        q: 'Complete using "too" or "enough": "I can\'t buy that luxury bag because it is _______ expensive and my budget isn\'t big _______."',
        options: [
          'too / enough',
          'enough / too',
          'very / enough',
          'so / enough'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 71, lesson: 'Unit 4: Too + adj vs. Adj + enough (p. 65)', period: 'period2', difficulty: 'medium' },
        hint: 'تأتي too قبل الصفة لتفيد الزيادة المانعة، بينما تأتي enough بعد الصفة.',
        explanation: 'التركيب الصحيح: too + adjective (too expensive = أغلى من اللازم) وnot + adjective + enough (not big enough = ليس كبيراً بما يكفي).',
        trap: 'انتبه لموضع الكلمتين: too تسبق الصفة، وenough تتبع الصفة.'
      }
    ]
  },
  {
    id: 'eng_p2_u5_vocab',
    subject: 'english',
    period: 'period2',
    title: 'Unit 5 (ص 68–81): Did You Hurt Yourself? — الحوادث والإصابات',
    questions: [
      {
        q: 'According to Saudi General Directorate of Traffic safety guidelines, what are the FIVE major causes of automobile crashes?',
        options: [
          'Flat bicycle tires, faulty skateboards, dry summers, helmets, and seat belts',
          'Distracted driving, fatigue (11 PM–8 AM), speeding, tailgating, bad weather',
          'Traffic signals, posted speed limits, bright headlights, wide avenues, mirrors',
          'Midday errands, electric kettles, skate parks, and underground parking garages'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 75, lesson: 'Unit 5: Automobile Crashes Report (p. 69)', period: 'period2', difficulty: 'easy' },
        hint: 'تشمل التشتت والتعب الليلي والسرعة والقيادة العدوانية وسوء الطقس.',
        explanation: 'يذكر تقرير المرور خمسة أسباب رئيسية: تشتت السائق، إرهاق السائق (خاصة بين 11 مساءً و8 صباحاً)، السرعة، القيادة العدوانية كالملاصقة (tailgating)، وسوء الأحوال الجوية.',
        trap: 'نسبة الوفيات المذكورة في التقرير نحو 20 حالة وفاة يومياً في المملكة وحوالي 1.35 مليون عالمياً (وفاة كل 25 ثانية).'
      },
      {
        q: 'Which common English injury verb-noun collocation is CORRECTLY matched?',
        options: [
          'fracture your eye / poke your ankle / sprain your hair / cut shadow',
          'burn your nose by blinking / poke your molar with warm soup',
          'sprain a cycling helmet / fracture a car seat belt buckle',
          'sprain ankle / fracture arm / poke eye / burn hand'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 78, lesson: 'Unit 5: Vocabulary — Common Injuries (p. 72)', period: 'period2', difficulty: 'easy' },
        hint: 'الالتواء (sprain) للكاحل، والكسر (fracture) للعظم، والوخز (poke) للعين.',
        explanation: 'المتلازمات اللفظية الصحيحة للإصابات: sprain ankle (التواء الكاحل)، fracture arm (كسر الذراع)، poke eye (إصابة العين)، burn hand (حرق اليد)، cut finger، break nose.',
        trap: 'لا يُستخدم الفعل sprain مع العيون أو الأنف.'
      },
      {
        q: 'In a conversation between two friends, Sameer broke both legs in a motorcycle skid (saved by his helmet), while Jasem also ended up in the hospital with bruises on his bicycle. What caused Jasem\'s bicycle accident and injury?',
        options: [
          'His motorcycle skidded on an icy road while wearing two helmets',
          'He accidentally fell out of an airplane during World War I',
          'He swerved his bike to avoid a squirrel without a helmet',
          'He touched an exposed electric wire while repairing a floor lamp'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 79, lesson: 'Unit 5: Conversation (p. 73)', period: 'period2', difficulty: 'medium' },
        hint: 'قارن بين حادث سمير بالدراجة النارية وحادث جاسم بالدراجة الهوائية.',
        explanation: 'في المقارنة بين الحادثين: سمير انزلقت دراجته النارية وكسر ساقيه لكن الخوذة حمته، أما جاسم فسقط عن دراجته الهوائية لتفادي سنجاب ولم يكن يرتدي خوذة فأصيب بكدمات.',
        trap: 'لا تخلط بين سمير (كسر الساقين + خوذة) وجاسم (سنجاب + كدمات بدون خوذة).'
      },
      {
        q: 'In everyday conversational English, what does the expression "Look at it this way" mean?',
        options: [
          'Think about the situation differently',
          'Look straight at the traffic signal ahead',
          'It is nearly impossible to escape from here',
          'I have never witnessed anything quite like it'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 79, lesson: 'Unit 5: Real Talk (p. 73)', period: 'period2', difficulty: 'medium' },
        hint: 'تُقال لتقديم جانب إيجابي أو زاوية تفكير أخرى للموقف.',
        explanation: 'عبارة Look at it this way = another way to think about something، وstuck in = caught and unable to move out، وlucky day = good fortune، وI guess = not totally sure.',
        trap: 'stuck in هي التي تعني العجز عن الحركة أو الخروج.'
      },
      {
        q: 'In two documented cases of extraordinary survival—skydiver Bob Hail (Nov 1972) and drag racer Phil Lamattina (Sept 2007)—what happened to both men?',
        options: [
          'Both passed away shortly after crashing near the end of the runway',
          'Bob Hail collided with a fast ostrich along the Abha mountain road',
          'Bob Hail survived a 900m chute fall; Phil survived a 500 km/h crash',
          'Phil Lamattina was struck by a falling meteorite in northern Italy in 1680'
        ],
        answer: 2,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 80, lesson: 'Unit 5: Reading — Unusual Accidents (pp. 74–75)', period: 'period2', difficulty: 'hard' },
        hint: 'رغم خطورة السقوط بالمظلة والانفجار بسرعة 500 كم/س، نجا الاثنان!',
        explanation: 'نجا بوب هيل بعد تعطل المظلتين وسقوطه 900 متر بسرعة 128 كم/س، ونجا فيل لاماتينا من كرة نار بسرعة 500 كم/س في سباق بريزبان 2007، بينما قتل نيزك مانفريدو سيتالا عام 1680 ونجا فينياس غيج بعد اختراق قضيب حديدي لرأسه.',
        trap: 'انتبه: النعامة (180 كجم، 70 كم/س) رُصدت على طريق أبها، أما سباق 500 كم/س فكان في أستراليا.'
      },
      {
        q: 'Match the meanings of these three English verbs: "to weave through", "to hurl", and "to burst".',
        options: [
          'weave = stay motionless; hurl = whisper softly; burst = freeze solid',
          'weave = move by turning; hurl = throw hard; burst = explode',
          'weave = wear a helmet; hurl = fall asleep; burst = recover quickly',
          'weave = walk backward; hurl = measure weight; burst = repair cleanly'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 81, lesson: 'Unit 5: Reading Vocabulary (p. 75)', period: 'period2', difficulty: 'medium' },
        hint: 'تدل الكلمات الثلاث على التعرّج وتفادي العوائق، والقذف بقوة، والانفجار.',
        explanation: 'معاني المفردات: bald = no hair، to challenge = contest/fight against، weave through = move by turning and avoiding، to hurl = throw with great force، to burst = explode، to recover = get better.',
        trap: 'to recover تعني التعافي والتحسن وليس الانفجار.'
      }
    ]
  },
  {
    id: 'eng_p2_u5_grammar',
    subject: 'english',
    period: 'period2',
    title: 'Unit 5 (ص 70–79): القواعد (Reflexives, So/Neither, Must, Adverbs)',
    questions: [
      {
        q: 'Choose the correct Reflexive Pronoun: "The boys didn\'t turn off the electricity, so they gave _______ a shock. And Sarah cut _______ with a knife."',
        options: [
          'themselves / herself',
          'theirselves / herself',
          'himself / myself',
          'themselves / himself'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 76, lesson: 'Unit 5: Reflexive Pronouns (p. 70)', period: 'period2', difficulty: 'easy' },
        hint: 'الفاعل والمنعكس يعودان على الشخص نفسه (they -> themselves).',
        explanation: 'الضمائر الانعكاسية للجمع الغائب هي themselves (لا توجد كلمة theirselves)، وللمفردة المؤنثة herself.',
        trap: 'تذكّر: ourself / themself / theirselves أخطاء إملائية شائعة؛ الصحيح ourselves / themselves.'
      },
      {
        q: 'Complete using "because" or "so": "He was wearing a helmet, _______ he didn\'t hurt his head. She fell _______ the floor was wet."',
        options: [
          'because / so',
          'although / so',
          'so / because',
          'neither / so'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 76, lesson: 'Unit 5: Because vs. So (p. 70)', period: 'period2', difficulty: 'easy' },
        hint: 'يأتي بعد so النتيجة، بينما يأتي بعد because السبب.',
        explanation: 'تدل so على النتيجة (لذلك لم يتأذَّ)، وتدل because على السبب (لأن الأرضية كانت مبللة).',
        trap: 'اقرأ المعنى دائماً لتعرف أيهما السبب وأيهما النتيجة.'
      },
      {
        q: 'Agree with the following statements using So / Neither: 1) "I\'ve never had a car accident."  2) "I once broke my arm."',
        options: [
          '1) So have I.  2) Neither have I.',
          '1) Neither do I.  2) So have I too.',
          '1) Neither am I.  2) So do I.',
          '1) Neither have I.  2) So did I.'
        ],
        answer: 3,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 77, lesson: 'Unit 5: So and Neither (p. 71)', period: 'period2', difficulty: 'hard' },
        hint: 'طابق النفي بـ Neither والإثبات بـ So مع استخدام نفس الفعل المساعد للزمن.',
        explanation: 'الجملة الأولى منفية في المضارع التام (\'ve never) لذا نرد بـ Neither have I. الجملة الثانية مثبتة في الماضي البسيط (broke) لذا نستخدم المساعد did: So did I.',
        trap: 'انتبه لاختيار الفعل المساعد المطابق للزمن (have للمضارع التام، did للماضي البسيط، am لـ be).'
      },
      {
        q: 'Complete the negative and positive agreement: "I\'m not tired at all." — "_______."  /  "I need a new helmet." — "_______."',
        options: [
          'Neither do I. / So am I.',
          'Neither am I. / So do I.',
          'So am I. / Neither do I.',
          'Neither did I. / So did I.'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 77, lesson: 'Unit 5: So / Neither Agreement (p. 71)', period: 'period2', difficulty: 'medium' },
        hint: 'الأولى فيها am نفي فتأخذ Neither am I، والثانية مضارع بسيط إثبات فتأخذ So do I.',
        explanation: 'مع I\'m not نكرر am في النفي (Neither am I)، ومع الفعل المضارع البسيط الإيجابي need نستخدم do (So do I).',
        trap: 'لا تستخدم Neither بعد جملة مثبتة أبداً.'
      },
      {
        q: 'Which modal expresses an OFFICIAL TRAFFIC LAW / STRONG OBLIGATION rather than mild advice?',
        options: [
          'Drivers must stop at red lights and obey the speed limit.',
          'Drivers should maybe slow down if they happen to feel like it.',
          'Drivers might choose to stop at red lights during rush hour.',
          'Drivers could accelerate quickly across quiet intersections.'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 84, lesson: 'Unit 5: Modal Auxiliaries Must / Should (p. 78)', period: 'period2', difficulty: 'easy' },
        hint: 'القوانين الرسمية والإلزام القوي يُعبّر عنها بـ must / must not.',
        explanation: 'تُستخدم must / must not للقوانين والتعليمات الإلزامية القوية، بينما should / shouldn\'t للنصيحة.',
        trap: 'بعد must وshould يأتي الفعل في المصدر دائماً بدون to.'
      },
      {
        q: 'Choose the sentence with ALL Adverbs of Manner formed CORRECTLY:',
        options: [
          'She drives careful and goes fastly; she works hardly and performs goodly.',
          'She drives carefully and goes fastly; she works hard and performs good.',
          'She drives carefuller and goes faster; she works harder and performs weller.',
          'She drives carefully and goes fast; she works hard and performs well.'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 84, lesson: 'Unit 5: Adverbs of Manner (p. 78)', period: 'period2', difficulty: 'medium' },
        hint: 'الظرف من good هو well، وظرفا fast وhard يبقيان كما هما بدون -ly.',
        explanation: 'في اشتقاق ظروف الحال (Adverbs of Manner): careful -> carefully، أما fast -> fast وhard -> hard (لا نضيف -ly)، وgood -> well.',
        trap: 'الكلمتان fastly وgoodly غير موجودتين، وكلمة hardly تعني "بالكاد" وليس "بجد".'
      },
      {
        q: 'Complete the prepositions of place & directions: "The pharmacy is _______ the bank and the café, and the hospital is _______ King Fahd Avenue. Turn _______ at the corner."',
        options: [
          'next / in / straight',
          'across / at / leftly',
          'between / on / right',
          'between / under / fastly'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 85, lesson: 'Unit 5: Prepositions of Place & Directions (p. 79)', period: 'period2', difficulty: 'medium' },
        hint: 'بين مكانين نستخدم between، ومع اسم الشارع on، وللاتجاه Turn right/left أو Go straight.',
        explanation: 'نستخدم between لموقع بين مكانين، وon مع أسماء الشوارع (on King Fahd Avenue) وin مع المدن، وصيغة الأمر للتوجيه: Go straight / Turn right / Take a left.',
        trap: 'انتبه: الشارع يأخذ حرف الجر on وليس in.'
      }
    ]
  },
  {
    id: 'eng_p2_u6_vocab',
    subject: 'english',
    period: 'period2',
    title: 'Unit 6 (ص 82–95): Take My Advice — الصحة والقيادة الآمنة',
    questions: [
      {
        q: 'In health education, what is the medical condition known as "anorexia"?',
        options: [
          'A highway accident caused by driving overnight between 11 PM and 8 AM',
          'A balanced fitness program combining daily walking and hydration',
          'A common cold remedy prescribed to soothe a painful sore throat',
          'An eating disorder among youth avoiding food to stay overly slim'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 88, lesson: 'Unit 6: HelpSite4U — Anorexia (p. 82)', period: 'period2', difficulty: 'easy' },
        hint: 'يرتبط بالرغبة المفرطة في النحافة وتجنّب الطعام.',
        explanation: 'فقدان الشهية العصبي (anorexia) هو اضطراب أكل يصيب من يرغبون في مظهر نحيف فيمتنعون عن تناول الطعام رغم حاجة أجسامهم له.',
        trap: 'لا تخلط بين النحافة الصحية عبر الرياضة والتغذية (Keeping Fit) وبين اضطراب anorexia.'
      },
      {
        q: 'Which safe driving practice is strongly recommended for responsible motorists?',
        options: [
          'Overtake slower cars on narrow two-lane roads to save commute time',
          'Obey speed limits, slow at intersections, avoid phones, plan routes',
          'Accelerate quickly through yellow and red signals at intersections',
          'Wait until after merging onto traffic to fasten your seat belt'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 89, lesson: 'Unit 6: Driving Safety Tips (p. 83)', period: 'period2', difficulty: 'easy' },
        hint: 'تشمل النصائح ربط الحزام وتجنب الهاتف والتجاوز الخطر والتخطيط المسبق للمسار.',
        explanation: 'من نصائح القيادة الآمنة: الالتزام بالسرعة النظامية، التمهل عند التقاطعات، تجنب استخدام الهاتف والتجاوز في الطرق الضيقة والتفحيط، وربط حزام الأمان ومراجعة المسار قبل الانطلاق.',
        trap: 'التجاوز في الطرق الضيقة ذي المسارين (narrow roads) محذّر منه بشدة.'
      },
      {
        q: 'In everyday English idioms, what does a speaker mean when saying "I\'m feeling down" and "To be honest..."?',
        options: [
          '"feeling down" = feeling sad; "To be honest" = adds candid emphasis',
          '"feeling down" = tripping on stairs; "To be honest" = telling a joke',
          '"feeling down" = feeling energetic; "To be honest" = changing topics',
          '"feeling down" = sitting low; "To be honest" = turning down offers'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 93, lesson: 'Unit 6: Conversation & Real Talk (p. 87)', period: 'period2', difficulty: 'medium' },
        hint: 'تدل الأولى على الحالة النفسية الحزينة، والثانية على تأكيد الصراحة في الكلام.',
        explanation: 'تعبير feeling down يعني الشعور بالحزن أو الإحباط (depressed)، وlook out for myself تعني الاهتمام بمصلحتي فقط، وTo be honest لتقوية الصراحة في العبارة.',
        trap: 'feeling down ليس شعوراً جسدياً بالسقوط، بل حالة نفسية من الضيق.'
      },
      {
        q: 'In nutrition and habit-change advice, what characterizes "comfort eating" and fast-food dependency, and how should one overcome it?',
        options: [
          'Choosing fresh green salads and fruits whenever feeling upbeat',
          'Quitting balanced diets right after eating a single sweet cookie',
          'Linking hunger to fast food; cut down gradually and don\'t give up',
          'Drinking chilled water every two days to curb sweet cravings'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 94, lesson: 'Unit 6: Reading — Breaking the Habit (pp. 88–89)', period: 'period2', difficulty: 'medium' },
        hint: 'الوجبات السريعة غنية بالنشويات والسكريات والدهون المشبعة، والنصيحة عدم اليأس عند الهفوة.',
        explanation: 'إن ربط الجوع بالوجبات السريعة علامة إدمان على طعام مشبع بالنشويات والسكر والدهون المشبعة، والحل هو التقليل التدريجي وعدم الاستسلام عند زلة واحدة.',
        trap: 'النص ينصح بعدم الاستسلام (don\'t give up) إذا حدث تراجع مؤقت.'
      },
      {
        q: 'Match each common health symptom with its appropriate remedy: 1) headache  2) cough  3) skin rash.',
        options: [
          '1) apply skin cream  2) take painkiller  3) drink warm tea',
          '1) take cough syrup  2) wear an arm cast  3) take vitamin D',
          '1) skip a night sleep  2) go for a jog  3) put ice on ears',
          '1) take painkiller  2) take cough syrup  3) use skin cream'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 99, lesson: 'Unit 6: Medicine Vocabulary & When-Clauses (p. 93)', period: 'period2', difficulty: 'easy' },
        hint: 'مسكن الألم للصداع، وشراب السعال للكحة، والكريم للطفح الجلدي.',
        explanation: 'في مفردات الصحة والعلاج: عند الصداع نأخذ مسكناً (painkiller)، وعند السعال نأخذ شراب سعال (cough syrup)، وللطفح الجلدي نستعمل كريماً، وللزكام/الإنفلونزا مشروبات دافئة وراحة بالسرير.',
        trap: 'انتبه للتمييز بين rash (طفح جلدي -> cream) وcough (سعال -> syrup).'
      },
      {
        q: 'In English pronunciation, where does the MAIN stress fall in two-word and three-word phrasal verbs like "put off", "turn down", and "put up with"?',
        options: [
          'On the initial verb element: PUT off, TURN down, PUT up with',
          'On the object pronoun placed at the very end of the clause',
          'On the second part (particle): put OFF, turn DOWN, put UP with',
          'On the final preposition "with" in three-word phrasal verbs'
        ],
        answer: 2,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 92, lesson: 'Unit 6: Pronunciation — Stress in Phrasal Verbs (p. 86)', period: 'period2', difficulty: 'hard' },
        hint: 'التشديد الصوتي يقع على الجزيء الثاني في الفعل المركب.',
        explanation: 'في نطق الأفعال المركبة: يقع النبر الرئيسي (main stress) على الجزء الثاني: put OFF، turn DOWN، وكذلك في الفعل الثلاثي put UP with.',
        trap: 'في الأفعال المركبة الثلاثية مثل put up with يقع النبر على الكلمة الثانية (UP) وليس الثالثة (with).'
      }
    ]
  },
  {
    id: 'eng_p2_u6_grammar',
    subject: 'english',
    period: 'period2',
    title: 'Unit 6 (ص 84–93): القواعد (Modals, Phrasal Verbs & Quantifiers)',
    questions: [
      {
        q: 'Which advice modal is the STRONGEST warning (stronger than "should" and "ought to")?',
        options: [
          'would rather',
          'might easily',
          'had better',
          'could simply'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 90, lesson: 'Unit 6: Grammar — Advice Modals (p. 84)', period: 'period2', difficulty: 'easy' },
        hint: 'تتضمن معنى التحذير بأن عاقبة سيئة قد تقع إذا لم تفعل ذلك.',
        explanation: 'ترتيب قوة أفعال النصيحة: الأضعف might/could، ثم should، ثم ought to، والأقوى على الإطلاق had better (مثل: You\'d better wear a seat belt).',
        trap: 'صيغة النفي الصحيحة هي had better not + base verb (وليس hadn\'t better).'
      },
      {
        q: 'Choose the GRAMMATICALLY CORRECT sentence when the object of a separable phrasal verb is a PRONOUN:',
        options: [
          'Those old magazines are cluttering the desk—throw them away!',
          'Those old magazines are cluttering the desk—throw away them!',
          'You should put off it until tomorrow morning at the office.',
          'Please turn down it before we start the meeting right now.'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 90, lesson: 'Unit 6: Phrasal Verbs — Pronoun Placement (p. 84)', period: 'period2', difficulty: 'medium' },
        hint: 'عندما يكون المفعول به ضميراً (it / them)، يجب وضعه بين الفعل وحرف الجر.',
        explanation: 'قاعدة ذهبية في الأفعال المركبة: المفعول الاسم يمكن وضعه قبل الحرف أو بعده (throw the papers away / throw away the papers)، لكن الضمير (them / it) يجب أن يتوسط الفعل والحرف: throw them away.',
        trap: 'وضع الضمير في النهاية (throw away them) خطأ نحوي صريح.'
      },
      {
        q: 'Match the correct meanings of these four common phrasal verbs: "put off", "give up", "take up", and "turn down".',
        options: [
          'put off = begin; give up = tolerate; take up = discard; turn down = increase',
          'put off = postpone; give up = stop; take up = begin hobby; turn down = refuse',
          'put off = discard; give up = accept; take up = refuse; turn down = postpone',
          'put off = get along; give up = save up; take up = borrow; turn down = launch'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 90, lesson: 'Unit 6: Two-Word Phrasal Verbs (p. 84)', period: 'period2', difficulty: 'medium' },
        hint: 'تذكّر: أقلع عن العادة (give up)، بدأ هواية (take up)، أجّل (put off)، رفض (turn down).',
        explanation: 'معاني الأفعال المركبة: put off = postpone، give up = stop doing، take up = begin a hobby/sport، throw away = discard، turn down = refuse.',
        trap: 'كثيرون يخلطون بين take up (يبدأ هواية جديدة) وgive up (يتوقف عن عادة).'
      },
      {
        q: 'What do the three-word phrasal verbs "get along with" and "put up with" mean?',
        options: [
          'get along with = run away from; put up with = organize neatly',
          'get along with = argue constantly; put up with = refuse offers',
          'get along with = postpone tasks; put up with = start a hobby',
          'get along with = have a friendly bond; put up with = tolerate'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 90, lesson: 'Unit 6: Three-Word Phrasal Verbs (p. 84)', period: 'period2', difficulty: 'medium' },
        hint: 'الأولى تعني الانسجام الودّي، والثانية تعني تحمّل وضع مزعج.',
        explanation: 'تعبير get along with يعني الانسجام والعلاقة الطيبة مع شخص، وput up with يعني التحمّل والصبر على وضع سيء أو مزعج.',
        trap: 'الأفعال الثلاثية غير قابلة للفصل (inseparable): المفعول يأتي دائماً بعد الكلمة الثالثة.'
      },
      {
        q: 'Choose the correct negative advice modal: "You look exhausted. You _______ stay up late tonight."',
        options: [
          'don\'t ought to / not should',
          'ought not to / shouldn\'t',
          'hadn\'t better to stay',
          'mightn\'t to stay up'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 90, lesson: 'Unit 6: Negative Advice Modals (p. 84)', period: 'period2', difficulty: 'easy' },
        hint: 'نفي ought to هو ought not to، ونفي should هو shouldn\'t.',
        explanation: 'في صيغ النفي: shouldn\'t + base verb، وought not to + base verb، وhad better not + base verb.',
        trap: 'تأكد من وجود to مع ought not to وعدم وجودها مع shouldn\'t.'
      },
      {
        q: 'Complete with "How many" or "How much": "_______ sugar do you take in your tea, and _______ cups of water do you drink daily?"',
        options: [
          'How much / How many',
          'How many / How much',
          'How often / How many',
          'How many / How often'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 98, lesson: 'Unit 6: How many / How much (p. 92)', period: 'period2', difficulty: 'easy' },
        hint: 'السكر غير معدود (sugar)، أما الأكواب (cups) فجمع معدود.',
        explanation: 'نستخدم How much قبل الأسماء غير المعدودة (sugar, water, money, time)، وHow many قبل الأسماء المعدودة الجمع (cups, calories, eggs).',
        trap: 'السوائل والمواد مثل sugar وcoffee غير معدودة، لكن عبواتها مثل cups معدودة.'
      },
      {
        q: 'Choose the right Quantity Expressions: "I eat _______ fresh fruit, only _______ cookies, and just _______ honey."',
        options: [
          'many / a little / a few',
          'a few / much / many',
          'much / a little / a few',
          'a lot of / a few / a little'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 98, lesson: 'Unit 6: Quantity Expressions (p. 92)', period: 'period2', difficulty: 'medium' },
        hint: 'تُستخدم a few للمعدود الجمع (cookies)، وa little لغير المعدود (honey)، وa lot of مع الاثنين في الإثبات.',
        explanation: 'قاعدة تعبيرات الكمية: a lot of / lots of تأتي مع المعدود وغير المعدود في الجمل المثبتة، وa few تأتي مع المعدود الجمع فقط (cookies)، وa little مع غير المعدود فقط (honey).',
        trap: 'في الجمل الإخبارية المثبتة نُفضّل a lot of بدلاً من much.'
      }
    ]
  },

  // ======================== FINAL PERIOD (Book pp. 2 - 96) ========================
  {
    id: 'eng_final_connect',
    subject: 'english',
    period: 'final',
    title: 'Connect (ص 2–5): الحقائق والآراء والوظائف اللغوية والنغمة',
    questions: [
      {
        q: 'In reading comprehension and critical thinking, what is the key difference between a FACT and an OPINION?',
        options: [
          'Facts focus on dining preferences while opinions give historical dates',
          'A fact can be verified as true; an opinion states a personal belief',
          'Facts rely on "I think" while opinions rely on measured statistics',
          'Neither facts nor opinions can be confirmed with outside evidence'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 8, lesson: 'Connect: Fact or Opinion (pp. 2–3)', period: 'final', difficulty: 'easy' },
        hint: 'الحقيقة ترتبط بمعلومات مثبتة يمكن التحقق منها، بينما الرأي يعبر عن قناعة شخصية.',
        explanation: 'الحقيقة (Fact) معلومة موثقة قابلة للتحقق موضوعياً (مثل الأرقام والتواريخ الحقيقية)، أما الرأي (Opinion) فيعبّر عن وجهة نظر شخصية قد يختلف حولها الناس.',
        trap: 'الأرقام والتواريخ الحقيقية تدل غالباً على حقائق، بينما التفضيلات والأحكام القيمية آراء.'
      },
      {
        q: 'Which English expression is used to EXPRESS A PREFERENCE and which to AGREE OR DISAGREE POLITELY?',
        options: [
          'Preference: "Give my regards to..." / Agreeing: "Can you make it today?"',
          'Preference: "He is booked up all week." / Agreeing: "Gate 9 is boarding."',
          'Preference: "I\'d rather go for..." / Agreeing: "I see your point, but..."',
          'Preference: "What a nice surprise!" / Agreeing: "Take a mild painkiller."'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 9, lesson: 'Connect: Expressing Opinion & Agreement (p. 3)', period: 'final', difficulty: 'medium' },
        hint: 'ابحث عن تعبير يبدأ بـ I\'d rather للتفضيل، وعبارة I see your point لمناقشة الرأي بأدب.',
        explanation: 'للتعبير عن التفضيل والرأي نستخدم I\'d rather go for... / What do you think of...؟ وللموافقة أو الاختلاف اللبق: I certainly agree / Look at it this way / I see your point, but...',
        trap: 'عبارة Give my regards to خاصة بالتحية والوداع، لا بالرأي.'
      },
      {
        q: 'In an English dialogue about travel greetings and farewells, Ashraf unexpectedly bumps into his friend Ted and Ted\'s brother Jack as they prepare to depart on a flight abroad. Where does this encounter take place?',
        options: [
          'At King Khalid Airport before Saudia flight 380 at Gate 9 to Denver',
          'At a neighborhood dental clinic on a rainy Monday morning appointment',
          'Inside the Tulsa concrete vault during the fifty-year time capsule opening',
          'At Yas Marina Circuit in Abu Dhabi before the international car race'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 10, lesson: 'Connect: Greetings & Farewells (p. 4)', period: 'final', difficulty: 'medium' },
        hint: 'تذكّر رقم الرحلة وبوابة المغادرة والوجهة إلى دنفر.',
        explanation: 'في حوار التحية والوداع، التقى تيد وشقيقه جاك بصديقهما أشرف في مطار الملك خالد الدولي أثناء سفرهما على الخطوط السعودية رحلة 380 من البوابة 9 إلى دنفر.',
        trap: 'العبارات الوداعية في المشهد: Give my regards to... / Say hello to... / What a surprise!'
      },
      {
        q: 'In a dental clinic appointment dialogue, why is Mrs. Phillips offered an opening in an hour even though the dentist is "booked up all week"?',
        options: [
          'The clinic normally stays open for brief morning emergency visits',
          'The dentist forgot to record half of his scheduled afternoon visits',
          'She asked the front desk to reserve a commercial flight ticket instead',
          'There was an urgent cancellation, so she can come in this morning'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 11, lesson: 'Connect: Making an Appointment (p. 5)', period: 'final', difficulty: 'easy' },
        hint: 'العبارة الأساسية لحجز موعد طارئ رغم امتلاء الجدول: cancellation.',
        explanation: 'في حوار عيادة الأسنان، رغم أن الطبيب booked up all week، أبلغ موظف الاستقبال السيدة فيليبس بوجود إلغاء (cancellation) خلال ساعة وسألها: Can you make it this morning?',
        trap: 'booked up تعني محجوز بالكامل وليس مغلقاً بشكل دائم.'
      },
      {
        q: 'In English pronunciation, which intonation pattern correctly matches Yes/No questions versus ordinary statements?',
        options: [
          'Yes/No questions use falling pitch while everyday statements rise',
          'Yes/No questions use rising pitch; statements use falling pitch',
          'Both sentence types use flat level pitch with little vocal variation',
          'Introductory greetings are the sole phrases spoken with rising pitch'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 10, lesson: 'Connect: Rising & Falling Intonation (p. 4)', period: 'final', difficulty: 'medium' },
        hint: 'أسئلة هل (Yes/No) ترتفع نبرة الصوت في نهايتها.',
        explanation: 'في نبرة الصوت (Intonation): ترتفع النبرة (Rising intonation) في أسئلة Yes/No مثل Are you flying to Dubai?، وتنخفض النبرة (Falling intonation) في الجمل الخبرية مثل Ted talks about you all the time.',
        trap: 'لا تخلط بين أسئلة Yes/No (صاعدة) والجمل الخبرية (هابطة).'
      },
      {
        q: 'Which expression politely asks for an EARLIER appointment when a schedule is full?',
        options: [
          'I would rather fly out to Denver right now.',
          'Give my warm regards to the front desk staff.',
          'Would it be possible to see him/her sooner?',
          'What on earth are you doing in the office?'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 11, lesson: 'Connect: Making an Appointment Phrases (p. 5)', period: 'final', difficulty: 'easy' },
        hint: 'تتضمن كلمة sooner لطلب موعد أقرب.',
        explanation: 'لطلب موعد أبكر بطريقة مهذبة من موظف المواعيد نستخدم: Would it be possible to see him/her sooner?',
        trap: 'العبارات الأخرى خاصة بالوداع أو الدهشة أو السفر.'
      }
    ]
  },
  {
    id: 'eng_final_exp1_3',
    subject: 'english',
    period: 'final',
    title: 'Expansion Units 1–3 (ص 48–53): كحل مصر القديمة والأنشودة',
    questions: [
      {
        q: 'In an archaeological chemistry study by Philippe Walter (Louvre Museum & CNRS) on ancient Egyptian eye kohl, what did researchers discover about its lead salts?',
        options: [
          'Ancient kohl contained pure gold flakes that sharpened night vision',
          'Lead chloride crystals destroyed human white blood cells right away',
          'Ancient Egyptians imported kohl directly from Oklahoma back in 1957',
          'Low lead salt doses trigger immune cells to fight bacteria in the eyes'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 56, lesson: 'Expansion Units 1–3: Eye Make-up in Ancient Egypt (pp. 50–51)', period: 'final', difficulty: 'medium' },
        hint: 'اكتشف أن الجرعات الضئيلة تحفّز الجهاز المناعي وتعمل كمطهر ووقاية.',
        explanation: 'أثبت فيليب والتر (متحف اللوفر والمركز الوطني الفرنسي CNRS) أن الجرعات المنخفضة من أملاح الرصاص تحفّز الخلية لإنتاج جزيء ينشّط الجهاز المناعي لمهاجمة البكتيريا، فاستُخدم الكحل كمطهر ووقاية طبية للعين.',
        trap: 'الدراسة تبيّن فائدة الجرعة الضئيلة المنضبطة على خلية مفردة، رغم سمّية الرصاص في الجرعات الكبيرة.'
      },
      {
        q: 'Match the meanings of these three English words: "concoct", "disinfectant", and "preventive".',
        options: [
          'concoct = mix ingredients; disinfectant = kills bacteria; preventive = stops illness',
          'concoct = break down fully; disinfectant = cosmetic brush; preventive = post-surgery',
          'concoct = inspect under glass; disinfectant = mineral water; preventive = infectious',
          'concoct = promote a product; disinfectant = pungent odor; preventive = extravagant'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 57, lesson: 'Expansion Units 1–3: Reading Vocabulary (p. 51)', period: 'final', difficulty: 'medium' },
        hint: 'كلمة concoct تعني مزج مكونات غير معتادة، وdisinfectant مطهر قاتل للبكتيريا.',
        explanation: 'معاني المفردات: concoct = mix ingredients not normally combined، وdisinfectant = destroys bacteria، وpreventive = intended to stop illness، وimmune system = الجهاز المناعي، وstriking = attractive in an unusual way.',
        trap: 'احفظ بقية القائمة: molecule = smallest chemical unit of 2+ atoms، وcell = smallest part of a living thing.'
      },
      {
        q: 'In the Louvre/CNRS study of ancient Egyptian kohl, how did researchers measure the biochemical reaction of a single living cell to lead chloride?',
        options: [
          'By burying a classic car inside a sealed concrete vault',
          'Through an optical telescope placed atop Mount Vesuvius',
          'Using a tiny electrode to measure the cell reaction',
          'With a small microwave heater tested in central Riyadh'
        ],
        answer: 2,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 57, lesson: 'Expansion Units 1–3: Reading Detail (p. 50)', period: 'final', difficulty: 'hard' },
        hint: 'استخدم الفريق قطباً كهربائياً دقيقاً (tiny electrode) على خلية واحدة.',
        explanation: 'استخدم الباحثون في فرنسا قطباً كهربائياً متناهي الصغر (tiny electrode) لاختبار أثر كلوريد الرصاص على خلية واحدة وقياس الجزيئات المنبعثة.',
        trap: 'تمت التجربة على مستوى الخلية المفردة وليس على حيوانات كبيرة.'
      },
      {
        q: 'What do the English expressions "grown", "to come true", and "to carry on" mean?',
        options: [
          'grown = infants; come true = fall short; carry on = pause briefly',
          'grown = adults; come true = happen; carry on = continue',
          'grown = tall trees; come true = travel far; carry on = give up',
          'grown = retired; come true = overlook; carry on = turn away'
        ],
        answer: 1,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 58, lesson: 'Expansion Units 1–3: Chant Along (pp. 52–53)', period: 'final', difficulty: 'easy' },
        hint: 'تدل الأولى على مرحلة البلوغ، والثانية على تحقق الحلم، والثالثة على الاستمرار.',
        explanation: 'معاني التعبيرات: grown = adults (بالغون)، come true = happen as predicted (تتحقق)، on their own = alone (بمفردهم)، path = way of life، وcarry on = continue (يستمرون).',
        trap: 'عبارة carry on معناها المواصلة (continue) وليس التوقف.'
      },
      {
        q: 'Choose the correct verb tense for an action with an immediate present result: "Someone _______ my car! Let\'s call the police right now."',
        options: [
          'has been stealing',
          'was stealing',
          'stole already',
          'has stolen'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 54, lesson: 'Expansion Units 1–3: Language Review (p. 48)', period: 'final', difficulty: 'medium' },
        hint: 'الحدث وقع للتو وأثره واضح في الحاضر (السيارة مفقودة)، وهو حدث مكتمل غير مستمر.',
        explanation: 'السرقة حدث لحظي مكتمل له أثر في الحاضر، لذا نستخدم المضارع التام البسيط (has stolen) لا المستمر.',
        trap: 'الأفعال اللحظية المكتملة مثل steal لا تأتي مع المستمر للتعبير عن فقدان السيارة.'
      },
      {
        q: 'Read this online student forum summary: "Writer 1 argues that online search tools speed up research and link families globally, while Writer 2 warns that excessive screen time reduces face-to-face contact and spreads misinformation." What is the central question of this forum debate?',
        options: [
          'Whether computers and the Internet are good or bad for daily life',
          'How designers sculpt clay scale models for luxury automobiles',
          'Why major highway traffic accidents increase during winter storms',
          'How traditional honey remedies help soothe a persistent cough'
        ],
        answer: 0,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 55, lesson: 'Expansion Units 1–3: Forum Debate (p. 49)', period: 'final', difficulty: 'easy' },
        hint: 'يقارن الكاتبان بين فوائد البحث والتواصل الرقمي ومخاطر الإفراط في الشاشات.',
        explanation: 'يدور حوار المنتدى حول تقييم الحاسوب والإنترنت (Good or bad?) وموازنة فوائده في المعرفة والتواصل مقابل مخاطره.',
        trap: 'تركز الآراء في النقاش على إيجابيات وسلبيات التقنية الرقمية والشبكة العنكبوتية.'
      }
    ]
  },
  {
    id: 'eng_final_u1_u3',
    subject: 'english',
    period: 'final',
    title: 'المراجعة النهائية: الوحدات 1–3 (ص 6–47)',
    questions: [
      {
        q: 'Choose the correct verb forms: "Look! The water _______ right now, so please turn off the stove." / "I _______ how this machine works."',
        options: [
          'boils / am not understanding',
          'is boil / didn\'t understood',
          'is boiling / don\'t understand',
          'boiled / am not understand'
        ],
        answer: 2,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 14, lesson: 'Final Review: Unit 1 Grammar', period: 'final', difficulty: 'medium' },
        hint: 'الحدث الجاري أمامك الآن (Look!) يأخذ مضارعاً مستمراً، والفعل التقريري (understand) يأخذ بسيطاً.',
        explanation: 'وجود Look! وright now يدل على حدث جارٍ الآن (is boiling)، بينما understand فعل تقريري لا يقبل -ing فنقول don\'t understand.',
        trap: 'لا تعكس القاعدتين فتستخدم المستمر مع الفعل التقريري.'
      },
      {
        q: 'Choose the correct Present Perfect forms: "Yousef _______ at the bank since high school, and Khaled _______ a TV reporter for five years."',
        options: [
          'is working / has been being',
          'was working / is being',
          'worked / has been being',
          'has been working / has been'
        ],
        answer: 3,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 31, lesson: 'Final Review: Unit 2 Tenses', period: 'final', difficulty: 'medium' },
        hint: 'فعل work يأتي بالمضارع التام المستمر مع since، أما فعل الكينونة be (فعل تقريري) فيأتي بالمضارع التام البسيط مع for.',
        explanation: 'مع since وfor من الماضي للحاضر: has been working للفعل النشاطي، بينما الفعل be لا يُستخدم في المستمر فيُصاغ has been.',
        trap: 'لا نستخدم has been being في هذه الصيغ!'
      },
      {
        q: 'Choose the correct relative pronoun and time prepositions: "A mentor is a person _______ guides you _______ your free time _______ Saturdays."',
        options: [
          'who / in / on',
          'which / at / in',
          'who / on / at',
          'whose / at / in'
        ],
        answer: 0,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 36, lesson: 'Final Review: Unit 2 Form/Meaning/Function', period: 'final', difficulty: 'hard' },
        hint: 'العاقل يأخذ who، وfree time تأخذ in، وأيام الأسبوع Saturdays تأخذ on.',
        explanation: 'للعاقل نستخدم who (أو that)، وللتعبيرات الزمنية نستخدم: in his/your free time، وon Saturdays.',
        trap: 'تذكّر حرف الجر in قبل free time وليس at.'
      },
      {
        q: 'Complete the sentences with the correct tag questions: "They aren\'t leaving tomorrow, _______?" and "You want to study medicine, _______?"',
        options: [
          'aren\'t they / aren\'t you',
          'are they / don\'t you',
          'are they / won\'t you',
          'do they / don\'t you'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 51, lesson: 'Final Review: Unit 3 Tag Questions', period: 'final', difficulty: 'medium' },
        hint: 'الجملة الأولى فيها aren\'t نفي فتُجبر على الإثبات are they؛ والثانية فعل مضارع بسيط want فيُعكس بـ don\'t you.',
        explanation: 'تُعكس الإشارة ويبقى الفعل المساعد كما هو: aren\'t leaving -> are they؟ والفعل want في المضارع البسيط يستدعي don\'t you؟',
        trap: 'احذر وضع aren\'t you مع فعل عادي مثل want.'
      },
      {
        q: 'Which historical timeline of major 20th-century space, communication, and cultural milestones is 100% accurate?',
        options: [
          '1932: Telstar launched -> 1957: Apollo 11 -> 1973: Riyadh regained -> 1990: Tulsa capsule opened',
          '1902: UAE founded -> 1958: Saudi Arabia unified -> 1985: WWW invented -> 1990: Telstar',
          '1957: Sputnik & Tulsa -> 1962: Telstar -> 1969: Apollo 11 -> 1985: STS-51G',
          '1955: Sputnik 2 -> 1962: Prince Sultan STS-51G -> 2007: Tim Berners-Lee created WWW'
        ],
        answer: 2,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 13, lesson: 'Final Review: Units 1 & 3 Milestones', period: 'final', difficulty: 'hard' },
        hint: 'رتّب الأحداث: 1957 (سبوتنيك + تولسا)، 1962 (تيلستار)، 1969 (أبولو + أول رسالة إنترنت)، 1985 (رحلة ديسكفري).',
        explanation: 'جميع التواريخ في الخيار الصحيح دقيقة تاريخياً: 1957 (سبوتنيك 1 في أكتوبر ودفن كبسولة تولسا في يونيو)، 1962 (تيلستار)، 1969 (أبولو 11 وأول رسالة ستانفورد)، 1985 (الأمير سلطان بن سلمان).',
        trap: 'فُتحت كبسولة تولسا عام 2007 وليس 1990، واكتُشفت شبكة الويب WWW عام 1990.'
      },
      {
        q: 'Based on formal English vocabulary, what does the phrase "transforming a hub into a thriving, ambitious enterprise" mean?',
        options: [
          'Closing down an outdated concrete vault so it rusts underground',
          'Avoiding team collaboration and remaining largely unmotivated',
          'Setting aside historical heritage in favor of short-term trade',
          'Changing a central place into a prosperous, driven business'
        ],
        answer: 3,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 19, lesson: 'Final Review: Units 1 & 3 Vocabulary', period: 'final', difficulty: 'easy' },
        hint: 'ادمج معاني: transforming, hub, thriving, ambitious, enterprise.',
        explanation: 'transforming = changing completely، hub = center، thriving = prosperous and strong، ambitious = determined to succeed، enterprise = business.',
        trap: 'thriving تعني مزدهر وقوي، وليس عفا عليه الزمن (obsolete).'
      }
    ]
  },
  {
    id: 'eng_final_u4_u6',
    subject: 'english',
    period: 'final',
    title: 'المراجعة النهائية: الوحدات 4–6 (ص 54–95)',
    questions: [
      {
        q: 'Choose the correct Passive and Comparative forms: "The first portable cell phone _______ by Martin Cooper in 1973, and modern phones are much _______ than early models."',
        options: [
          'was demonstrated / lighter',
          'demonstrated / the lightest',
          'is demonstrated / more light',
          'was demonstrate / as light'
        ],
        answer: 0,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 62, lesson: 'Final Review: Unit 4 Grammar', period: 'final', difficulty: 'medium' },
        hint: 'بوجود by Martin Cooper و1973 نستخدم ماضي مجهول، وبوجود than نستخدم مقارنة.',
        explanation: 'الفاعل غير عاقل مع تاريخ 1973 يوجب المبني للمجهول في الماضي (was demonstrated)، ووجود than يتطلب صيغة المقارنة للفظة القصيرة (lighter).',
        trap: 'لا نجمع بين more والصفة القصيرة light.'
      },
      {
        q: 'Choose the correct question word, pronoun, and possessive form: "_______ umbrella is this? That yellow _______ is _______, because my umbrella is still inside."',
        options: [
          'Who\'s / ones / her',
          'Whose / one / hers',
          'Whose / one / her',
          'Whom / ones / hers'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 71, lesson: 'Final Review: Unit 4 Form/Meaning/Function', period: 'final', difficulty: 'medium' },
        hint: 'للسؤال عن المالك نستخدم Whose، وللمفرد المحذوف one، ولضمير الملكية الغائب المؤنث hers.',
        explanation: 'Whose للسؤال عن الملكية (بخلاف Who\'s = Who is)، وone تعوض المفرد (umbrella)، وhers ضمير ملكية مستقل بدون اسم بعده.',
        trap: 'الفرق الإملائي بين Whose (لمن) وWho\'s (من هو) مهم جداً في الاختبارات.'
      },
      {
        q: 'Choose the correct reflexive pronoun and agreement responses: "I taught _______ how to fix bikes." — "_______! But I didn\'t enjoy riding without a helmet." — "_______."',
        options: [
          'me / Neither did I / So did I',
          'myself / So have I / Neither did I',
          'himself / So do I / Neither do I',
          'myself / So did I / Neither did I'
        ],
        answer: 3,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 77, lesson: 'Final Review: Unit 5 Grammar', period: 'final', difficulty: 'hard' },
        hint: 'علمتُ نفسي = myself، والتوافق مع ماضي مثبت (taught) = So did I، ومع ماضي منفي (didn\'t enjoy) = Neither did I.',
        explanation: 'تطابق تام للأزمنة والضمائر: I -> myself، والماضي البسيط الإيجابي taught -> So did I، والماضي البسيط المنفي didn\'t -> Neither did I.',
        trap: 'كلا الجملتين في الماضي البسيط، لذا نستخدم did في الردّين.'
      },
      {
        q: 'Choose the correct modal verb and adverb of manner: "You _______ drive _______ in heavy fog because visibility is poor."',
        options: [
          'must to / careful',
          'shouldn\'t / fastly',
          'must / carefully',
          'have to / goodly'
        ],
        answer: 2,
        difficulty: 'easy',
        sourceMeta: { pdfPage: 84, lesson: 'Final Review: Unit 5 Must & Adverbs', period: 'final', difficulty: 'easy' },
        hint: 'بعد must يأتي المصدر بدون to، ولوصف طريقة القيادة نستخدم الظرف (carefully).',
        explanation: 'بعد must نستخدم الفعل المجرد drive، ولوصف الفعل نستخدم ظرف الحال carefully وليس الصفة careful أو good.',
        trap: 'إضافة to بعد must (must to) خطأ نحوي متكرر.'
      },
      {
        q: 'Choose the correct phrasal verb and quantifiers: "You\'d better _______ smoking! And don\'t buy _______ junk food—eat only _______ snacks."',
        options: [
          'give up / much / a few',
          'give it up / many / a little',
          'put off / a few / much',
          'turn down / many / a lot'
        ],
        answer: 0,
        difficulty: 'hard',
        sourceMeta: { pdfPage: 98, lesson: 'Final Review: Unit 6 Grammar & Quantifiers', period: 'final', difficulty: 'hard' },
        hint: 'الإقلاع عن التدخين give up، وكلمة junk food غير معدودة، وsnacks جمع معدود.',
        explanation: 'give up smoking = الإقلاع عن التدخين؛ junk food اسم غير معدود يأخذ much في النفي؛ snacks جمع معدود يأخذ a few.',
        trap: 'كلمة food غير معدودة لذا لا تأخذ many ولا a few، بعكس snacks المعدودة.'
      },
      {
        q: 'Regarding separable phrasal verbs, which TWO ways are grammatical when using the NOUN "junk food" versus the PRONOUN "it"?',
        options: [
          '"throw away it" and "throw it away"',
          '"throw junk food away" and "throw it away"',
          '"put up junk food with" and "put up with it"',
          '"get with along him" and "get along him with"'
        ],
        answer: 1,
        difficulty: 'medium',
        sourceMeta: { pdfPage: 90, lesson: 'Final Review: Unit 6 Phrasal Verbs', period: 'final', difficulty: 'medium' },
        hint: 'الاسم المفعول به يقبل الموضعين في الفعل القابل للفصل، أما الضمير فلا يقبل إلا الوسط.',
        explanation: 'في الأفعال المركبة ذات الكلمتين القابلة للفصل: الاسم يأتي بين الكلمتين أو بعدهما، بينما الضمير (it/them) يجب وضعه بين الفعل والحرف فقط (throw it away).',
        trap: 'الأفعال الثلاثية مثل put up with لا تُفصل أبداً بأي حال.'
      }
    ]
  }
];
