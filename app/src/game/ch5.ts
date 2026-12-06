import type { GameState, Choice } from './types'
import type { TrilogyChapter, TrilogyStep } from './trilogy-types'

/* 第五章 · 微光。五次跟班沿核医学物理→γ相机/SPECT→PET→计数与重建推进。
 * 人物旧线在可选空档收束；临床不确定仍由医师处理。
 * 所有公共循环、输入保护、经营、存档、随机五题及凭证由共享运行时提供。 */
const portraits: Record<string, string> = {
  zhou: 'ch2_pixel_char_zhou', tang: 'ch2_pixel_char_tang', lei: 'ch2_pixel_char_lei',
  fan: 'ch2_pixel_char_fan', director: 'ch2_pixel_char_director',
  gu: 'char_pet_doctor', ning: 'char_pet_nurse', han: 'char_han',
  xu: 'ch2_pixel_pat_mystery', qian: 'pat_qian', trainee: 'char_new_trainee',
  wen: 'char_wen', elder: 'pat_oldman',
}
const steps: Record<string, TrilogyStep> = {}
type Line = [speaker: string, text: string, patch?: Partial<TrilogyStep>]
function scene(speaker: string, text: string, patch: Partial<TrilogyStep> = {}): TrilogyStep {
  return { speaker, text, sprite: speaker === 'me' ? 'me' : portraits[speaker] ?? '', sprite2: '', image: '', ...patch }
}
function chain(prefix: string, lines: Line[], next: string, common: Partial<TrilogyStep> = {}) {
  let background = common.bg
  lines.forEach(([speaker, text, patch], i) => {
    background = patch?.bg ?? background
    steps[`${prefix}_${i}`] = scene(speaker, text, { ...common, bg: background, next: i + 1 < lines.length ? `${prefix}_${i + 1}` : next, ...patch })
  })
}
function ask(id: string, text: string, choices: Choice[], patch: Partial<TrilogyStep> = {}) {
  steps[id] = scene('sys', text, { ...patch, choices })
}
function detour(text: string, next: string, flag: string): Choice {
  const icon = text.startsWith('休息室') ? '☕' : text.startsWith('走廊') || text.startsWith('宿舍') ? '🚪' : '📁'
  return { icon, text, next, cond: { notFlag: flag, ap: 1 }, effect: { ap: -1 }, disabledReason: '行动力不足；可在小卖部喝咖啡，或继续值班。' }
}
function finish(id: string, text: string, flag: string) {
  steps[id] = scene('sys', text, { bg: 'bg_pet_dorm', effect: { gold: 150, flag }, end: true })
}

// 第四章只留下进修愿望。报名、出发和送行都在第一班打卡前。
chain('c5_apply', [
  ['sys', '2028年10月，县院。你送走一位去市院做PET/CT复查的患者。他问了两遍该去哪栋楼，你翻了半天才找到电话。回办公室，你把核医学中心的号码写在值班本最后一页。', { sprite: portraits.director }],
  ['me', '主任，市院核医学中心有个两周的跟班名额，我想报名。县里送过去的检查，我也想亲眼看看是怎么接上的。'],
  ['director', '行，名你自己报。替班先跟小吴商量好。回来给我们讲讲那边怎么接人，食堂留五分钟就够了。'],
], 'c5_training_depart_0', { bg: 'bg_office_day' })
chain('c5_training_depart', [
  ['sys', '11月2日下午，进修通知到了。明天去澜江市三甲医院核医学中心，两周、五次跟班。你把通知和车票塞进随身包。', { image: 'cg_c5_training_notice_v3', imageLabel: '核医学进修出发｜通知、车票与行李', closeup: true }],
  ['me', '地址存了，宿舍也问了。进医院可别再绕一圈。'],
  ['sys', '小吴发来排好的替班表，末尾添了一句：“老周的饺子快上桌了。”你放下行李，先去了科室。'],
], 'c5_pro_0', { bg: 'bg_office_day' })

// 出发前：老周完成交接；第一班不会把退休聚餐错算成第二次班后结算。
chain('c5_pro', [
  ['sys', '2028年11月2日晚。明天你要去市院进修，今晚科室先给老周送行。最后一盘饺子端过来，大家又给他腾出一块地方。', { bg: 'bg_retirement' }],
  ['tang', '哎，饭来了。周老师，您是正式离岗，还是明天又回来拿充电器？', { voice: 'vox_trilogy_tang_v2', sprite2: portraits.zhou }],
  ['zhou', '来了？茶还热着。充电器拿了，醋还没给我。', { voice: 'vox_trilogy_zhou_v2', sprite2: portraits.tang }],
  ['fan', '大学那边有您讲课的照片，记得发。别只拍一排空椅子。'],
  ['zhou', '校外带教，偶尔去。没让我天天站讲台。'],
  ['director', '先把交接讲清楚。明天早班已经排好，您签完单子，今晚就别再看手机了。', { voice: 'vox_trilogy_director_v2' }],
  ['sys', '散场后，你陪老周回更衣室。他从柜门里揭下排班表，装进纸袋。', { bg: 'bg_office' }],
  ['zhou', '这个柜门得往上提一点。换锁没用，合页松。'],
  ['sys', '你接住那张写满改动的交接单。最下面是几年前登记整改的补充说明。'],
  ['zhou', '当年漏登记是我做的，说明夹在这儿。接班的人问起，你给他看。'],
  ['sys', '老周把钥匙放上桌。柜子空了，桌角剩下一张折过的纸。'],
  ['zhou', '日常保养写在上面了。最后那行你看了再走。', { giftTo: 'zhou' }],
], 'c5_pro_q', { bg: 'bg_retirement' })
ask('c5_pro_q', '纸条的最后一行写着：“早餐别总吃泡面。”你把它折好。', [
  { text: '「市院食堂好不好吃，等我回来告诉您。」', next: 'c5_pro_food' },
  { text: '「以后带学生，不许只让人自己想。」', next: 'c5_pro_student' },
], { bg: 'bg_office', sprite: portraits.zhou, image: 'item_zhou_note' })
steps.c5_pro_food = scene('zhou', '你先拍菜单。别只拍食堂门口。', { bg: 'bg_office', next: 'c5_pro_note_0' })
steps.c5_pro_student = scene('zhou', '椅子还是得自己搬。你到了市院也记得拍菜单，别只拍食堂门口。', { bg: 'bg_office', next: 'c5_pro_note_0' })
chain('c5_pro_note', [
  ['sys', '老周把便笺往你手里一塞。上半张记着保养和报修电话，最后那行专管你吃什么。', { bg: 'bg_office', image: 'item_zhou_note', imageLabel: '老周的交接便笺', imageKind: 'object', effect: { item: 'c5_zhou_note', flag: 'c5_zhou_departed', badge: 'c5_handover' } }],
  ['zhou', '明天谁接早班？'],
  ['me', '我出发。小吴接，他已经确认过了。'],
  ['sys', '老周点点头，把自己那只旧保温杯放进袋里。你关上柜门，陪他走到科室门口。'],
], 'c5_pro_receiving_0', { bg: 'bg_office' })
chain('c5_pro_receiving', [
  ['sys', '急诊护士领来一位穿旧外套的老人。检查申请和临时身份条码夹在一起，证件栏还等着补齐。', { bg: 'bg_corridor', sprite: portraits.elder }],
  ['elder', '周医生在吗？我没带齐证件，以前有人说，这时候来能找到他。'],
  ['me', '今天我接您。急诊这份申请已经有号，我先帮您对上。', { sprite2: portraits.elder }],
  ['sys', '你核对临时身份与申请号，把检查接进同一条记录。小唐拨通救助联系人的分机，值班医师过来接手评估。'],
  ['tang', '报告出来由今晚的医师解释。后补材料的联系人也写好了，明天换班照着这个找。', { sprite2: portraits.elder }],
  ['elder', '那我先坐这儿。这个号别替我弄丢，我自己总记不住。'],
  ['sys', '你把编号写大些，扶他坐下。老周在门边站了一会儿，手里攥着旧杯子。看你把申请接稳了，他才把门推开。', { image: 'cg_c5_zhou_handoff_v2', closeup: true, cameraMotion: 'settle' }],
  ['zhou', '我走了啊。醋的事，下回再找你们。'],
  ['sys', '老周把旧杯子往袋底放稳，推门出去。小唐继续跟电话那头确认接人的时间，你把当班联络表递给值班医师。'],
], 'c5_arrival_0', { bg: 'bg_corridor' })
chain('c5_arrival', [
  ['sys', '第二天清晨，你拖着箱子出门。小唐把昨晚没吃完的饺子装好，说路上别再买一碗泡面。车窗外的县城退成一排屋顶，老周的便笺夹在进修通知里。'],
  ['sys', '午后抵达澜江市三甲医院。门诊大厅比县里大得多，你绕错一次楼，才在核医学中心的路牌下找到报到处。', { bg: 'bg_pet_center_day_v2' }],
  ['sys', '登记、领进修证、确认宿舍和带教安排。工作人员在地图上圈出三个地方：中心、宿舍、食堂；你把食堂旁边的关门时间也抄了下来。'],
  ['sys', '傍晚，你把箱子送进宿舍。床头灯亮着，窗外开始暗下来。室友留了一张纸：“热水往左拧，右边只是看起来像热水。”', { bg: 'bg_pet_dorm' }],
  ['sys', '简单安顿后，你按约回到中心。先跟着走了一遍候诊区、摄取区和控制台，把门禁范围、设备交接与求助分机认清；行李留在宿舍，随身只带本子。', { bg: 'bg_pet_center' }],
  ['sys', '18:10，晚间交接开始。进修证挂好，你来到打卡机前，市院的第一班从这里算起。'],
], 'c5_s1_0', { bg: 'bg_corridor' })

// 第1班：新地方、示踪剂订单、设备原理。资料间两件独立事项可免费返回。
chain('c5_s1', [
  ['sys', '11月3日，18:10。核医学中心的护士站只剩两个人。靠门的护士替你摁住快被吹掉的排班表，戴眼镜的医生朝你招手。', { sprite: portraits.gu, sprite2: portraits.ning }],
  ['gu', '到了？我是顾老师。路上跟着“核磁”的牌子走过没？', { voice: 'vox_c5_gu_v2', sprite2: portraits.ning }],
  ['ning', '我叫宁宁。我看见他绕回来了，没好意思喊。', { voice: 'vox_c5_ning_v2', sprite2: portraits.gu }],
  ['me', '绕了一圈，食堂倒是找着了。'],
  ['gu', '这就够了。先跟我收今天的片，明天的药单一会儿再对。'],
  ['sys', '宁宁刚把两个杯子放下，药房来电话说送达时间变了。她把明早的名单摊开，给你让出半张桌子。', { sprite: portraits.ning }],
], 'c5_s1_hub', { bg: 'bg_pet_center' })
ask('c5_s1_hub', '第一批检查已交接。顾老师去核报告，你有一小段空档。', [
  { icon: '📁', text: '资料间：看看交接资料', next: 'c5_s1_archive', cond: { notFlag: 'c5_archive_entered', ap: 1 }, effect: { ap: -1, flag: 'c5_archive_entered' }, disabledReason: '行动力不足；可以喝咖啡再来。' },
  { text: '返回资料间，接着看尚未看完的资料', next: 'c5_s1_archive', cond: { flag: 'c5_archive_entered', notFlag: 'c5_schedule_seen', notFlag2: 'c5_safety_seen' } },
  { text: '资料间：还有一份安全说明', next: 'c5_s1_archive', cond: { flag: 'c5_schedule_seen', notFlag: 'c5_safety_seen' } },
  { text: '资料间：还有一份配送时间表', next: 'c5_s1_archive', cond: { flag: 'c5_safety_seen', notFlag: 'c5_schedule_seen' } },
  detour('休息室：宁宁正在找微波炉旋钮', 'c5_s1_ning_0', 'c5_s1_ning_done'),
  detour('宿舍走廊：问清夜里那串脚步声', 'c5_s1_hall_0', 'c5_s1_hall_done'),
  { text: '回控制台，核对订单', next: 'c5_s1_order_0' },
], { bg: 'bg_pet_center' })
ask('c5_s1_archive', '资料室。一本配送时间表和一张放射性药物区域说明，各压着一枚回形针。', [
  { text: '看配送时间表', next: 'c5_s1_schedule', cond: { notFlag: 'c5_schedule_seen' } },
  { text: '看工作区域说明', next: 'c5_s1_safety', cond: { notFlag: 'c5_safety_seen' } },
  { text: '先离开，稍后可以免费回来', next: 'c5_s1_hub' },
], { bg: 'bg_pet_control' })
steps.c5_s1_schedule = scene('sys', '时间表里，“预计到院”和“实际校准”分了两栏。你顺着箭头找到收货、测活度与注射的记录位置，在随身页上记下次日联系人。', { bg: 'bg_pet_control', card: 'c5_timing', effect: { flag: 'c5_schedule_seen' }, next: 'c5_s1_archive' })
steps.c5_s1_safety = scene('sys', '工作区说明把人员通道、患者等候与摄取区域分开标明。你对照刚才走过的路线，找到了培训确认处；进修证的挂绳还不能替你开每一道门。', { bg: 'bg_pet_center', card: 'c5_radiation', effect: { flag: 'c5_safety_seen' }, next: 'c5_s1_archive' })
chain('c5_s1_ning', [
  ['ning', '这饭盒转半圈就停，我还以为它只热右边。', { giftTo: 'ning' }],
  ['sys', '你检查托盘，发现下面卡着一个饭盒盖。没有拆机，拿掉盖子后转盘恢复。'],
  ['ning', '行，今晚不用吃左右温差套餐了。你要是饿，冰箱上层那盒是空的，别高兴太早。', { effect: { flag: 'c5_s1_ning_done' } }],
], 'c5_s1_hub', { bg: 'bg_breakroom' })
chain('c5_s1_hall', [
  ['sys', '顾老师说交接还要等一会儿，你回近处的宿舍取充电线。门外，脚步走到楼梯口就停，隔一会儿又从头响起。'],
  ['sys', '你开门看。保洁阿姨拖着带水的长拖把，轮子遇到松动地砖就顿一下。'],
  ['sys', '她指了指地上的维修标记：“明天换。”你拿好线回中心，在宿舍群里说了声不用担心。', { effect: { flag: 'c5_s1_hall_done' } }],
], 'c5_s1_hub', { bg: 'bg_pet_dorm' })
chain('c5_s1_order', [
  ['ning', '药房说明早的车会晚到，几位患者也得重新排。原来这一栏，还能照抄吗？'],
  ['me', '等一下。瓶子还封着，为什么晚一点就得重新算？'],
  ['gu', '瓶盖能拦住药，拦不住氟-18衰变。来，你把时间往后拖一点。', { card: 'c5_half_life' }],
], 'c5_s1_decay', { bg: 'bg_pet_control' })
steps.c5_s1_decay = scene('gu', '先看同一瓶，到了110分钟还剩多少。', { bg: 'bg_pet_control', tool: { kind: 'pet', task: 'decay', title: '这一份药，还剩多少？', prompt: '把时间拖到110分钟，再拖到220分钟。', help: '氟-18每过约110分钟，活度减半。220分钟后约剩四分之一。', next: 'c5_s1_decay_done' } })
steps.c5_s1_decay_done = scene('ning', '少的还真不少。我去问药房新的校准时间，患者那边我也打个电话。', { bg: 'bg_pet_control', effect: { skill: 1, badge: 'c5_clock', flag: 'c5_decay_done' }, next: 'c5_s1_order_q' })
ask('c5_s1_order_q', '宁宁把新的到院时间填好，看着教学页：“这份药少了一半，机器的读数也会刚好少一半吗？”', [
  { text: '先把同一份药的起点与等待时间圈出来，再看计数', next: 'c5_s1_order_safe' },
  { text: '请顾老师说说“活度”和“机器数到多少”差在哪儿', next: 'c5_s1_order_help' },
], { bg: 'bg_pet_control', sprite: portraits.gu })
steps.c5_s1_order_safe = scene('gu', '起点先对上。活度是单位时间内发生多少次衰变；机器还要看光子有没有到、接没接住。我们下一班再看它怎么数。', { bg: 'bg_pet_control', next: 'c5_s1_physics_0' })
steps.c5_s1_order_help = scene('gu', '活度是源的衰变速率，计数是机器接收到的事件。两者有关，探测效率、衰减和测量时间也得算在里面。', { bg: 'bg_pet_control', next: 'c5_s1_physics_0' })
chain('c5_s1_physics', [
  ['sys', '次日安排交好。顾老师打开一个发射源小模型，屏幕里的光子从目标内部向外走，和你熟悉的CT示意正好相反。', { card: 'c5_emission' }],
  ['me', 'CT的射线从外面来。这里是身体里面发出来的？'],
  ['gu', '对。这台机子等着体内的信号出来。药物去哪儿，图上才会在哪儿显出来。'],
  ['me', '所以半衰期是核素的事，摄取到哪里还跟药物有关。'],
  ['gu', '说对了。隔壁单光子室用的又是另一种，改天带你去看。', { card: 'c5_sources' }],
  ['sys', '宁宁把晚餐从微波炉里拿出来。你们把次日名单再念了一遍，姓名、时间、联系人都对上了。'],
], 'c5_s1_end', { bg: 'bg_pet_control' })
finish('c5_s1_end', '首班交接完成。你收到值班补贴150金币，回宿舍把空饭盒洗了。', 'c5_shift1_done')

// 第2班：一个老病人、一件技术问题；外渗来自已发生的质控记录，不新堆患者。
chain('c5_s2', [
  ['sys', '11月5日下午。候诊区有个大叔拿膝盖顶着袋底，腾出手找今天的单子。宁宁给他挪来一把椅子。', { sprite: portraits.qian, caseId: 'c5_qian' }],
  ['qian', '我姓钱。袋子这么厚，里面可不全是片子，有一半是挂号单。', { voice: 'vox_c5_qian_v2' }],
  ['ning', '顾老师正在核资料，您先坐，今天的检查安排已经确认。'],
  ['sys', '片袋最上面是今年的随访CT。老钱几年前做过肺部手术，这次CT上有一处新变化。', { image: 'cg_c5_qian_bag', closeup: true }],
  ['qian', '前几回都说挺稳的。这回来之前，我把地里的菜都浇了。'],
], 'c5_s2_qian_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_s2_qian_q', '他把装挂号单的那半边纸袋往你手边推了推。', [
  { icon: '📂', text: '把新旧片按日期分开', next: 'c5_s2_sort', effect: { flag: 'c5_qian_sorted' } },
  { icon: '💬', text: '「您有事惦记着？我听着呢。」', next: 'c5_s2_worry' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.qian })
steps.c5_s2_sort = scene('qian', '这个“2025”跟“2028”，我老看成一样。别把旧的丢了，我得拿回去。', { bg: 'bg_pet_center_day_v2', next: 'c5_s2_pre_0' })
steps.c5_s2_worry = scene('qian', '担心他们叫我又住院。地里的菜都浇好了，就是没跟老伴说。', { bg: 'bg_pet_center_day_v2', next: 'c5_s2_pre_0' })
chain('c5_s2_pre', [
  ['gu', '前片找到了。今天我想看两样：CT上变了什么，那一处的**示踪剂摄取**又是什么样。', { sprite2: portraits.qian }],
  ['sys', '做完准备、注射示踪剂后，宁宁领老钱去摄取区休息。他刚坐好，就拍了拍旁边那把椅子。', { bg: 'bg_pet_uptake_day_v2', sprite: portraits.qian }],
  ['qian', '那我不聊天了？我嘴闲不下来。'],
  ['ning', '现在先安静休息。等出来，您再给我讲菜怎么浇。'],
  ['sys', '宁宁替他掩上门。你回到控制台，离叫老钱进机房还有些时间。', { bg: 'bg_pet_control_day_v2' }],
], 'c5_s2_hub', { bg: 'bg_pet_center_day_v2' })
ask('c5_s2_hub', '老钱在摄取区歇着。你从椅背上拿下外套，顾老师还在控制台。', [
  detour('控制台旁：核对宁宁的外渗质控记录', 'c5_s2_leak_0', 'c5_leak_seen'),
  detour('休息室：顾老师的“消失的晚饭”', 'c5_s2_food_0', 'c5_s2_food_done'),
  detour('资料角：翻旧片对照的日期索引', 'c5_s2_index_0', 'c5_s2_index_done'),
  { text: '用市院明信片，给老周写两句', next: 'c5_s2_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { icon: '▶️', text: '回控制台看探测环', next: 'c5_s2_pair_intro_0' },
], { bg: 'bg_pet_control_day_v2' })
chain('c5_s2_leak', [
  ['ning', '这是前天一次注射外渗的记录，已经处理并报告了。我在补齐注射前后时间。'],
  ['me', '局部剩了不少，按原来的注射量算SUV，会不会失真？'],
  ['gu', '会。进到体内多少、局部留下多少，都影响这次结果。把实际情况补在原记录旁，我来判断还能怎么用。', { card: 'c5_extravasation' }],
  ['sys', '宁宁找到注射后的实际时间，你把补充说明夹在原页后面。两个时间都能看见，原数据也留着。', { effect: { flag: 'c5_leak_seen', badge: 'c5_true_record' } }],
], 'c5_s2_hub', { bg: 'bg_pet_control_day_v2' })
chain('c5_s2_pair_intro', [
  ['sys', '顾老师在控制台打开一段演示。环上两盏灯差不多同时亮，他拿笔在它们之间比划了一下。', { sprite: portraits.gu }],
  ['me', '我以为两头一亮，机器就知道是哪一点了。'],
  ['gu', '先连起来看看。正电子遇到电子湮灭，通常飞出两个约 **511 keV** 的光子。机器这回只知道哪两头接到了。', { card: 'c5_annihilation' }],
  ['ning', '两盏灯也可能各亮各的。顾老师等着看你会不会把它们认成一对。'],
], 'c5_s2_coincidence', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_coincidence = scene('gu', '试试环上这两个探测器。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'coincidence', title: '这两盏灯，算一对吗？', prompt: '点亮两端，再换一种事件，看画出来的线。', help: '同次湮灭、两颗光子都没转向时，这条线才对得上。把时间窗收窄，有些隔太久的信号就配不上了。', next: 'c5_s2_pair_done' } })
steps.c5_s2_pair_done = scene('ning', '知道这条线怎么来的了？我去叫老钱。刚才出门时，他还问我要不要先把鞋带松开。', { bg: 'bg_pet_control_day_v2', card: 'c5_coincidence', effect: { skill: 1, badge: 'c5_pair_line', flag: 'c5_pair_seen' }, next: 'c5_s2_acquire' })
chain('c5_s2_food', [
  ['gu', '我的饭盒在哪儿？刚才明明写了“顾”。', { giftTo: 'gu' }],
  ['ning', '您写的是“咕”。大家以为是保温盒发出的声音，放洗碗池了。'],
  ['gu', '我明天打印一个标签。今天先把饭救回来，别把“咕”洗掉了。', { effect: { flag: 'c5_s2_food_done' } }],
], 'c5_s2_hub', { bg: 'bg_breakroom' })
chain('c5_s2_index', [
  ['sys', '日期索引把术前、术后与本次分开。旧片显示稳定，只证明当时那次检查的情况。'],
  ['me', '难怪老钱老看混。隔了好几年，袋子里还挤着一块儿。'],
  ['sys', '你夹好对照目录，顾老师接手核对完整序列。', { effect: { flag: 'c5_s2_index_done' } }],
], 'c5_s2_hub', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_acquire = scene('sys', '老钱按呼叫走进检查室，在检查床上躺好。宁宁从窗口确认他的位置，采集床缓缓进入探测器环。', { bg: 'bg_pet_control_day_v2', scan: { kind: 'pet', label: '老钱｜本次PET/CT采集', durationMs: 3000, sound: 'trilogy_pet_scan_v2' }, next: 'c5_s2_scan_0' })
chain('c5_s2_scan', [
  ['sys', '采集结束，老钱坐起来先找自己的鞋。宁宁送他回候诊区，顾老师把鼠标让给你。', { sprite: portraits.gu }],
  ['me', '单看PET有个亮点，光从这张图我认不出它靠着哪一边。', { image: 'pet_fusion', imageLabel: '老钱｜本次 PET' }],
  ['gu', '对着那张**CT的轮廓**看。两段采集时呼吸不一样，胸腹交界很容易差那么一点。', { image: 'pet_fusion_ct', imageLabel: '老钱｜同次 CT' }],
], 'c5_s2_fusion', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_fusion = scene('gu', '盯着胸腹交界，把叠层挪一点。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'fusion', title: '亮点挨着哪儿？', prompt: '切回CT认轮廓，再拖动融合层，看同一个亮点落到了哪边。', image: 'pet_fusion', reference: 'pet_fusion_ct', images: { 融合: 'pet_lung' }, help: '拿CT的轮廓当参照。叠层一错位，同一处摄取就可能被看成落在另一边。', next: 'c5_s2_fusion_done' } })
steps.c5_s2_fusion_done = scene('gu', '挪这么点，亮的地方就像换了个家。临床上我会翻回原图，看它在其他切面落在哪儿。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', card: 'c5_fusion', effect: { skill: 1, badge: 'c5_same_place', flag: 'c5_fusion_done' }, next: 'c5_s2_image_q' })
ask('c5_s2_image_q', '顾老师打开老钱的本次图像。新变化处有摄取，画面没有给出一个现成答案。', [
  { icon: '🗂️', text: '翻出前片，一起看哪儿变了', next: 'c5_s2_context' },
  { icon: '💬', text: '「顾老师，哪些地方平时也会亮？」', next: 'c5_s2_bright' },
], { bg: 'bg_pet_control_day_v2', image: 'pet_lung', imageLabel: '老钱｜本次PET/CT同次对照', sprite: portraits.gu })
steps.c5_s2_context = scene('gu', '好，把日期并排放。这回多出来的地方要再查，老地方那两处我也认得出来。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', next: 'c5_s2_result_0' })
steps.c5_s2_bright = scene('gu', '你看心脏这片也有摄取。炎症有时也亮。老钱这块还得和以前的CT一起看。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', next: 'c5_s2_result_0' })
chain('c5_s2_result', [
  ['gu', '老钱，我比过前片了。这一处还有必要看下去。我给县里的医生回个电话，后面他跟您约。', { sprite2: portraits.qian, card: 'c5_uptake' }],
  ['qian', '那就给我一个人找。上次我在三栋楼里绕，手上全是单子。'],
  ['ning', '这儿，电话和时间都写在最上面。您拿出来给我看看，咱俩别各指各的单子。', { sprite2: portraits.qian }],
  ['qian', '大字这张。行，我回去也给老伴看一眼。'],
  ['sys', '你把联系单放到了老钱伸手就能抽出来的地方。临走他从袋底翻出两包菜种，往你手上一放。', { image: 'cg_c5_qian_seeds', imageLabel: '老钱留下的两包菜种', closeup: true, effect: { heart: 1, item: 'c5_qian_seeds', flag: 'c5_qian_gift', badge: 'c5_followup' } }],
  ['qian', '两包，一包给科里。窗台就能种，浇水别太勤。'],
], 'c5_s2_evening_0', { bg: 'bg_pet_center_day_v2' })
chain('c5_s2_evening', [
  ['sys', '老钱走后，候诊区慢慢空了。你们把最后一份报告与次日名单交好，外面的窗户已经映出室内的灯。'],
  ['ning', '菜种收稳了？我怕你当调料撒面里。'],
  ['me', '刚才确实看了一眼背面的做法。没有。'],
], 'c5_s2_end', { bg: 'bg_pet_center' })
finish('c5_s2_end', '第二班交接完成，值班补贴150金币。你把菜种收进干燥的抽屉，没有拆开当零食。', 'c5_shift2_done')

// 第3班：方向选择→闪烁与定位→多角度发射投影→同源重建。
chain('c5_s3', [
  ['sys', '11月8日，15:20。单光子室做完质控。宁宁提来两个一模一样的盒子，左边放教具，右边放饭。她想了想，又把两盒换了个位置。', { sprite: portraits.ning }],
  ['gu', '先不猜饭在哪。看看这个模体。屏幕上一个影子，你觉得里面有几个？'],
  ['ning', '反正我擦了两处。你不信，待会儿换一边看。'],
  ['me', '要是俩排成一条线，从这边看就叠住了。'],
  ['sys', '顾老师把模体和带小孔的准直器摆上工作台。你先从这个方向看，再决定要不要转相机。'],
], 'c5_s3_hub', { bg: 'bg_pet_control_day_v2' })
ask('c5_s3_hub', '单光子室交接完，你和顾老师回到工作站。操作前可以歇一小会儿。', [
  detour('资料角：看看“母核”和“子核”那两张标签', 'c5_s3_number_0', 'c5_number_seen'),
  detour('休息室：宁宁把教具盒和饭盒摆反了', 'c5_s3_ning_0', 'c5_s3_ning_done'),
  { text: '看准直器怎样留下方向', next: 'c5_s3_collimator' },
], { bg: 'bg_pet_control_day_v2' })
chain('c5_s3_number', [
  ['sys', '一张标签写母核，另一张写需要分离的短寿命子核。两者的半衰期不同，发生器把产生的子核收集出来使用。'],
  ['me', '所以这不是一瓶药少了，再给它兑回原来的浓度。'],
  ['gu', '对，是母核不断衰变生成子核，再把所需子核分离。配好的药又是下一步，名字别揉成一个。', { card: 'c5_sources', effect: { flag: 'c5_number_seen' } }],
], 'c5_s3_hub', { bg: 'bg_pet_control_day_v2' })
chain('c5_s3_ning', [
  ['ning', '别打开右边那盒。我把饺子带到工作站，教具倒放冰箱上了。', { giftTo: 'ning' }],
  ['me', '两个目标，还是两个饺子？'],
  ['ning', '饺子不止两个，放心。你拿左边，我去把饭救回来。', { effect: { flag: 'c5_s3_ning_done' } }],
], 'c5_s3_hub', { bg: 'bg_breakroom' })
steps.c5_s3_collimator = scene('gu', '拉长这些孔，看看哪些光子会被挡住。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'collimator', title: '留下哪条路？', prompt: '拖动孔长，看方向、计数和两个目标的轮廓怎么变。', help: '孔宽相同时，孔越长，斜着来的光子越难通过。留下来的计数少了，但方向更清楚。', next: 'c5_s3_detector_0' } })
chain('c5_s3_detector', [
  ['me', '孔长了，收得少些，方向倒更明白了。刚才晶体闪那一下，怎么变成屏幕上的一格？', { card: 'c5_collimator' }],
  ['gu', 'γ光子打上去，晶体闪一下。光电倍增管把这点光变成能测的电脉冲。', { card: 'c5_gamma_chain' }],
  ['me', '再从信号算出落在哪格？我还以为准直器后面就直接出图了。'],
  ['gu', '这么一格一格累起来。现在把相机转过去，我想看看刚才那个影子。', { effect: { flag: 'c5_gamma_chain_seen' } }],
], 'c5_s3_spect_intro_0', { bg: 'bg_pet_control_day_v2' })
chain('c5_s3_spect_intro', [
  ['me', '换个方向看，刚才挤成一处的两个目标分开了。'],
  ['gu', 'γ相机一个方向得到发射投影。SPECT从多个角度收投影，再重建断层，才能把这种重叠拆开。'],
  ['ning', '刚才那一眼只够猜。来，多收几个方向，看看谁猜对了。'],
], 'c5_s3_spect', { bg: 'bg_pet_control_day_v2' })
steps.c5_s3_spect = scene('gu', '方向少的时候，你只知道它俩挤在了一处。再多看几眼。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'spect', title: '从一个影子到两个目标', prompt: '增加观察方向，看投影怎样拼成一张断层。', help: '各角度量到的投影排成正弦图，再用滤波反投影重建同一模体。', next: 'c5_s3_spect_done' } })
steps.c5_s3_spect_done = scene('me', '现在看见两个了。刚才从正面看，我还以为只有一个长的。', { bg: 'bg_pet_control_day_v2', card: 'c5_spect', effect: { skill: 1, badge: 'c5_projection_turn', flag: 'c5_spect_seen' }, next: 'c5_s3_late_0' })
chain('c5_s3_late', [
  ['ning', '你收教具，我开饭盒。今天这个不用转过去看，光闻就知道是哪一个。'],
  ['sys', '吃完饭，窗外已经暗了。县院的旧项目回函到了，顾老师留在休息室等电话，你可以去看看。', { bg: 'bg_pet_control' }],
], 'c5_s3_after_hub', { bg: 'bg_pet_control_day_v2' })
ask('c5_s3_after_hub', '收班前还有一小段空档。', [
  detour('休息室：看看县院送来的回函', 'c5_s3_meeting_0', 'c5_sms_resolved'),
  { text: '用市院明信片，给老周写两句', next: 'c5_s3_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { text: '收好教具，下班', next: 'c5_s3_end' },
], { bg: 'bg_pet_control' })
// 可选八句闭合旧线；资料处理由院方完成，玩家不参加整班核查会。
steps.c5_s3_meeting_0 = scene('sys', '县院和接收方对过了原件。顾老师摊开回函，把电话移到桌子中间。小雷在那一头等着。', { bg: 'bg_breakroom', next: 'c5_s3_records_4' })
steps.c5_s3_records_4 = scene('sys', '首版提案、导出批次、合作登记和付款凭据能相互对应：小雷先提出商业算法合作、整理院内样本并收过报酬，院里原授权未涵盖这个用途。', { bg: 'bg_pet_control', image: 'cg_c5_record_confrontation_v2', closeup: true, card: 'c5_data_source', effect: { flag: 'c5_lei_origin_verified', badge: 'c5_source' }, next: 'c5_s3_reveal_4' })
steps.c5_s3_reveal_4 = scene('sys', '韩经理签过后续商业用途和交付的附件。院里先停了相关权限，正在追断网之前交出去的副本。', { bg: 'bg_breakroom', effect: { flag: 'c5_han_identified' }, next: 'c5_s3_reveal_5' })
steps.c5_s3_reveal_5 = scene('lei', '是我先提的，也收了钱。后来网是我断的，原件也留了。可前面那份合作，我一直没说。', { bg: 'bg_breakroom', communication: 'call', phone: portraits.lei, sprite: '', effect: { flag: 'c5_lei_accounted' }, next: 'c5_s3_sms_0' })
steps.c5_s3_sms_0 = scene('sys', '旧短信号码、发送时间和厂家旧工作号登记也已对上。你们接通雯雯，确认那两句提醒。', { bg: 'bg_breakroom', communication: 'call', next: 'c5_s3_sms_1' })
steps.c5_s3_sms_1 = scene('wen', '喂，听得见吗？两条是我发的。看见同批样本换了用途，我怕回收盒子把本地回执也带走。两版附件我都交了。', { bg: 'bg_breakroom', communication: 'call', phone: portraits.wen, sprite: '', voice: 'vox_trilogy_wen_v2', next: 'c5_s3_sms_4' })
steps.c5_s3_sms_4 = scene('sys', '雯雯交出的附件与独立存档一致。县院盒子的厂家外网始终断着，本地原件仍留院；查的是断网前已外传的资料。', { bg: 'bg_breakroom', card: 'c5_offline', effect: { flag: 'c5_sms_resolved', badge: 'c5_old_message' }, next: 'c5_s3_sms_5' })
steps.c5_s3_sms_5 = scene('gu', '这几页让院里接着查。我给你留了门，拿完饭盒就回去歇着吧。', { bg: 'bg_breakroom', effect: { flag: 'c5_source_checked' }, next: 'c5_s3_after_hub' })
finish('c5_s3_end', '第三班完成，值班补贴150金币。你从方向选择追到投影和断层，把两个小目标的教具收好。', 'c5_shift3_done')
// 已有中途档的旧资料节点只接入短收尾，不补造“已看完”旗标。
for (const id of ["c5_s3_lei_0","c5_s3_lei_1","c5_s3_lei_2","c5_s3_han_0","c5_s3_han_1","c5_s3_han_2","c5_s3_meeting_1","c5_s3_meeting_2","c5_s3_meeting_3","c5_s3_records_0","c5_s3_records_1","c5_s3_records_2","c5_s3_records_3","c5_s3_evidence_q","c5_s3_evidence","c5_s3_evidence_help","c5_s3_reveal_0","c5_s3_reveal_1","c5_s3_reveal_2","c5_s3_reveal_3","c5_s3_reveal_6","c5_s3_lei_q","c5_s3_lei_account","c5_s3_lei_both","c5_s3_sms_2","c5_s3_sms_3","c5_s3_sms_reason_0","c5_s3_sms_reason_1","c5_s3_sms_reason_2","c5_s3_sms_reason_3"]) {
  steps[id] = scene('sys', '这几页资料已经交由院方接续。顾老师把简要回函拿给你看。', { bg: 'bg_breakroom', next: 'c5_s3_meeting_0' })
}

// 第4班：先就诊，再查询旧记录；延迟显像属于同日医师安排。
chain('c5_s4', [
  ['sys', '11月11日，14:40。你刚站到控制台旁，手机响了。县院转诊名单上的许建平先到了市院。', { bg: 'bg_pet_control_day_v2', communication: 'call', phone: portraits.xu }],
  ['xu', '县里说你在这儿。我在两个楼中间，手上这单写着核医学，哪扇门才是？', { communication: 'call', phone: portraits.xu, sprite: '' }],
  ['me', '往有蓝椅子的大厅走。您坐那儿就行，我交了班出来找您。', { communication: 'call', phone: portraits.xu, sprite: '' }],
  ['sys', '候诊区，许建平把名字一笔一画写在格子中间，另一只手还压着那袋片子。', { bg: 'bg_pet_center_day_v2', sprite: portraits.xu, caseId: 'c5_xu' }],
  ['xu', '我带了旧片。今天提前一班车到的，结果还是差点走错门。', { voice: 'vox_trilogy_mystery_v2' }],
  ['me', '您总是提前一班到？'],
  ['xu', '以前跑长途，早到就能少慌一会儿。退休了，还是改不过来。'],
], 'c5_s4_hub', { bg: 'bg_pet_center_day_v2' })
ask('c5_s4_hub', '顾老师先做临床评估。患者尚未注射，你可以帮他处理一件与采集无关的事。', [
  detour('休息室：宁宁拿来一张手绘路线', 'c5_s4_map_0', 'c5_s4_map_done'),
  detour('控制台：与顾老师核对AI辅助范围', 'c5_s4_ai_0', 'c5_ai_seen'),
  { text: '回候诊区，继续本次检查', next: 'c5_s4_clinical_0' },
], { bg: 'bg_pet_center_day_v2' })
chain('c5_s4_father', [
  ['xu', '还有件小事。我父亲叫许守义，1998年就是从我们县转走的。我跑了好多趟，还是不知道后来去了哪。'],
  ['sys', '你陪他到档案窗口。工作人员核对关系和手上的转诊线索，联系了当年的接收医院。'],
  ['xu', '这回我带的是写着名字的单子。以前看见像他的片子，总忍不住多问一句。'],
  ['sys', '工作人员请他两天后等回电。许建平把受理回执放进另一边口袋，和自己的复诊单分开。', { effect: { flag: 'c5_father_applied' } }],
], 'c5_s4_archive_after', { bg: 'bg_pet_center' })
steps.c5_s4_archive_after = scene('sys', '许建平把口袋扣好，才朝电梯那边走。', { bg: 'bg_pet_center', next: 'c5_s4_end' })
chain('c5_s4_map', [
  ['ning', '外地人老在两栋楼之间绕。我画了这条线，你看看是不是漏了电梯。', { giftTo: 'ning' }],
  ['me', '没有漏电梯。漏了你自己藏饭盒的那间屋。'],
  ['ning', '那间不要画，患者真找进去，我的饺子就没了。', { effect: { flag: 'c5_s4_map_done' } }],
], 'c5_s4_hub', { bg: 'bg_breakroom' })
chain('c5_s4_ai', [
  ['gu', '工作站可以帮画区域、算摄取数值。这个自动结果还要复核位置和质量。'],
  ['me', '它要是给一个很干脆的“良性”，我们反而得看它依据什么。'],
  ['gu', '对。你看，它把边上的肌肉也圈进来了。先改位置，再和原图一起看。', { card: 'c5_ai', effect: { flag: 'c5_ai_seen' } }],
], 'c5_s4_hub', { bg: 'bg_pet_control_day_v2' })
chain('c5_s4_clinical', [
  ['gu', '许先生，县里送来的随访资料我看了。左颈那几处改变还在，这次主要看这一带。'],
  ['xu', '哦，今天是为脖子来的。腰那张我也带了，怕缺什么。'],
  ['gu', '带着没坏处。我先看颈部这袋。'],
  ['sys', '顾老师确认方案。准备和注射完成后，许建平在摄取区安静休息，把两只手放在外套上。你回控制台等采集安排。', { bg: 'bg_pet_uptake_day_v2', next: 'c5_s4_acquire' }],
  ['me', '左颈这一处摄取不特别高，CT的轮廓也还不能定性。', { image: 'pet_neck', bg: 'bg_pet_control_day_v2', imageLabel: '许建平｜本次颈部PET/CT对照' }],
  ['gu', '嗯。也得看是多久拍的、实际活度是多少。这个数放在整组图里看，目前还不能定性。', { image: 'pet_neck', card: 'c5_suv' }],
], 'c5_s4_gray_q', { bg: 'bg_pet_center_day_v2' })
steps.c5_s4_acquire = scene('sys', '到点后，宁宁领许建平走进检查室。他躺好，隔着窗口抬了一下手；采集床进入探测器环，你看着本次采集进度开始走动。', { bg: 'bg_pet_control_day_v2', scan: { kind: 'pet', label: '许建平｜本次PET/CT采集', durationMs: 3000, sound: 'trilogy_pet_scan_v2' }, next: 'c5_s4_attenuation_0' })
chain('c5_s4_attenuation', [
  ['sys', '采集结束。顾老师把本次颈部的融合图放到屏幕上，等你先开口。', { image: 'pet_neck', imageLabel: '许建平｜本次颈部PET/CT对照', next: 'c5_s4_read_q' }],
  ['gu', '顺着CT能看清，这几处在左颈深部。PET告诉我们这一带的摄取，边界和邻近结构还得回到CT。', { image: 'pet_neck' }],
  ['gu', 'CT还提供组织衰减的信息。图要是没对齐，亮点可能落错地方，校正也可能跟着出偏差。', { image: 'pet_neck', card: 'c5_attenuation' }],
], 'c5_s4_clinical_4', { bg: 'bg_pet_control_day_v2' })
ask('c5_s4_read_q', '顾老师问：“你想先核对哪一处？”', [
  { icon: '🔎', text: '顺着CT的轮廓，找亮处在左颈的什么位置', next: 'c5_s4_attenuation_1' },
  { icon: '🌓', text: '问问CT怎样帮PET补偿光子衰减', next: 'c5_s4_read_ac' },
], { bg: 'bg_pet_control_day_v2', image: 'pet_neck', sprite: portraits.gu })
steps.c5_s4_read_ac = scene('gu', '深处发出来的光子，一些在路上就没到探测器。只按收到多少去画，深处容易被低估。我们借CT估有多少在路上损失了。', { bg: 'bg_pet_control_day_v2', image: 'pet_neck', next: 'c5_s4_attenuation_2' })
ask('c5_s4_gray_q', '许建平坐下，指指屏幕：“这个亮得也不厉害，是不是就不用再查了？”', [
  { text: '「不能只看这个数，让顾老师结合结构和前片解释。」', next: 'c5_s4_gray_honest' },
  { text: '「您最怕听到哪一句？我们先把问题说清。」', next: 'c5_s4_gray_listen' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.xu, image: 'pet_neck' })
steps.c5_s4_gray_honest = scene('xu', '好。我刚才看见颜色不亮，就想赶紧回去。这回得把话听全。', { bg: 'bg_pet_center_day_v2', next: 'c5_s4_delay_0' })
steps.c5_s4_gray_listen = scene('xu', '怕又说“再看看”，我就不知道下一趟什么时候来。可这次我也不能假装不查。', { bg: 'bg_pet_center_day_v2', next: 'c5_s4_delay_0' })
chain('c5_s4_delay', [
  ['gu', '我想请您再等一阵，傍晚只补看颈部，用的还是刚才那次药。'],
  ['sys', '等到天擦黑，许建平回到候诊区。宁宁把椅子往暖气那边挪了挪。', { bg: 'bg_pet_center', sprite: portraits.ning, sprite2: portraits.xu }],
  ['gu', '刚才延迟那组变化不大，单凭这两次显像还分不清。复诊时把取样这件事也一起商量。', { card: 'c5_delayed' }],
  ['xu', '取样我想回家跟人说一声。复诊能先给个时间吗？我最怕回去就只剩“再等等”。'],
  ['gu', '能。你下周二来，我给县里回个电话，资料就放一处，省得两边再找。'],
  ['sys', '顾老师回工作站。宁宁把复诊单递过去，许建平照着单子一个字一个字地按进手机。', { sprite: portraits.xu }],
], 'c5_s4_record_guard', { bg: 'bg_pet_center_day_v2' })
steps.c5_s4_record_guard = scene('sys', '许建平把复诊提醒存进手机。宁宁帮他把字体调大一点，他终于不用举到眼前找那一行。', { bg: 'bg_pet_center', next: 'c5_s4_wait_0' })
chain('c5_s4_wait', [
  ['xu', '以前我跑车，等着发车还挺坐得住。今天这一会儿，比开几站路都长。'],
  ['me', '后面的联系时间已经约好。您要是没接到电话，就照这张单去找负责医师。'],
  ['xu', '嗯。先去吃点东西，不然我又要问为什么饿得慌。'],
  ['sys', '走到电梯口，许建平又摸了一遍放复诊单的地方。这次还没伸手找，手机屏幕上已经有了提醒。', { sprite: portraits.xu, effect: { badge: 'c5_two_pockets', flag: 'c5_xu_exam_done' } }],
], 'c5_s4_archive_q', { bg: 'bg_pet_center' })
ask('c5_s4_archive_q', '等电梯的时候，许建平摸出一张旧转诊单。“边上的查询窗口还没关？我想过去问问。”', [
  { icon: '📁', text: '陪他去档案窗口', next: 'c5_s4_father_0', cond: { notFlag: 'c5_father_applied' } },
  { icon: '🚪', text: '送他到电梯口，回科室交班', next: 'c5_s4_end' },
], { bg: 'bg_pet_center', sprite: portraits.xu })
finish('c5_s4_end', '第四班结束，值班补贴150金币。你收好本子，发现纸边还压着许建平给自己写的复诊时间。', 'c5_shift4_done')

// 第5班：同源计数涨落与重建；把观察留给接班的新同事。
chain('c5_s5', [
  ['sys', '11月14日，16:20。最后一次跟班从下午开始。你已经能不看路标找到更衣室，进门前还顺手替下一批进修生扶正了指示牌。'],
  ['gu', '最后给你看同一小源的几次计数。条件没改，这几个数却没完全相同。'],
  ['me', '第一回少了一点，第二回又多回来。我刚才差点去找设置哪里变了。'],
  ['ning', '计时键是我按的，没多按。今天先放过我，看看光子自己怎么来。'],
  ['sys', '顾老师打开第三班用过的同一个双目标模体。发射分布固定，工作站把累计计数和重建结果并排摆出来。'],
], 'c5_s5_hub', { bg: 'bg_pet_control_day_v2' })
ask('c5_s5_hub', '最后一班的计数比较已经准备好。开始前还有一段空档。', [
  detour('休息室：和顾老师整理转诊联系人', 'c5_s5_contacts_0', 'c5_contacts_done'),
  detour('走廊：宁宁教你认采集结束的提示', 'c5_s5_buzzer_0', 'c5_buzzer_done'),
  { text: '用市院明信片，给老周写两句', next: 'c5_s5_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { text: '拿育苗小盆，向老钱问问这两包菜种', next: 'c5_seed_pot_0', cond: { item: 'c5_seed_pot', flag: 'c5_qian_gift', notFlag: 'c5_seed_pot_used' }, effect: { loseItem: 'c5_seed_pot', flag: 'c5_seed_pot_used' } },
  { text: '回工作站，累计同一模体的计数', next: 'c5_s5_noise_0' },
], { bg: 'bg_pet_center_day_v2' })
chain('c5_s5_contacts', [
  ['gu', '这份表里，县院联系人不用都填你。你休假了，难道全院检查跟着休假？', { giftTo: 'gu' }],
  ['me', '会诊回复由负责医师接，资料补充按岗位交接。我们科留替班联系人。'],
  ['gu', '这就能用。你休假时，我也知道该找谁了。', { card: 'c5_referral', effect: { flag: 'c5_contacts_done', badge: 'c5_connection' } }],
], 'c5_s5_hub', { bg: 'bg_breakroom' })
chain('c5_s5_buzzer', [
  ['sys', '走廊空着，突然传来两声短促提示。你向摄取区望去，那间屋没有患者。'],
  ['ning', '等一下，先看隔壁。交接定时器今天换了电池，它比我们俩准点。'],
  ['sys', '你绕过门边，看见小定时器还在闪。宁宁按掉提示，把它摆回交接表旁；摄取区那扇门始终没有打开。', { effect: { flag: 'c5_buzzer_done', badge: 'c5_sound_source' } }],
], 'c5_s5_hub', { bg: 'bg_pet_center_day_v2' })
chain('c5_s5_qian', [
  ['sys', '你刚把对照关掉，护士站接到老钱的电话。宁宁递过话筒：“他说约上了，找你说句话。”', { communication: 'call', phone: portraits.qian }],
  ['qian', '我跟转诊的医生说上话了。本来怕又让我住下，结果人家说下周先去门诊。我也跟老伴说了，她还问我怎么憋到现在。', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['me', '这回知道该找谁了。您的菜种我也收好了。', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['qian', '拿回县里种，放屋里。找个旧饭盒都行，底下记得扎孔。', { communication: 'call', phone: portraits.qian, sprite: '', effect: { flag: 'c5_qian_followed' } }],
], 'c5_s5_dusk_0', { bg: 'bg_pet_control_day_v2' })
chain('c5_s5_noise', [
  ['me', '同一个目标，计数也会抖。那我怎么知道图上这一小团灰是结构，还是这一回恰好少接了几颗？'],
  ['gu', '别急着动设置。先把下一段计数加进去，同一模体、同一套重建。看那团灰待在哪儿。'],
], 'c5_s5_counting', { bg: 'bg_pet_control_day_v2' })
steps.c5_s5_counting = scene('gu', '跟住那两个目标，看看旁边的灰影。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'counting', title: '灰影待在哪儿？', prompt: '加进下一段计数，比较刚才和现在的断层。', help: '每段都有泊松计数涨落。有效事件积得越多，相对涨落通常越小，两处目标更容易辨认。', next: 'c5_s5_counting_done' } })
steps.c5_s5_counting_done = scene('me', '两个目标留在原地，边上的小灰块却没原来那么显眼。幸好刚才没先把它圈进去。', { bg: 'bg_pet_control_day_v2', card: 'c5_counting', effect: { skill: 1, badge: 'c5_counted_source', flag: 'c5_counting_seen' }, next: 'c5_s5_qian_0' })
chain('c5_s5_dusk', [
  ['sys', '宁宁收好候诊区的小凳子。你翻着这几天的演示，想起回县后的第一班已经排了个新人。'],
  ['gu', '我把两份模体演示给你拷一份。你第一次过来连更衣室都没找着，现在倒要去教别人了。'],
], 'c5_s5_report_q', { bg: 'bg_pet_control' })
// 商品只在持有且尚未用过时出现；消费、旗标与游标由共享运行时一起保存。
function postcard(prefix: string, next: string) {
  chain(prefix, [
    ['sys', '你把市院明信片摊在休息室桌上。正面是楼前那棵银杏，背面留着一大片空白，你把老周要的菜单照片调出来。', { image: 'item_c5_postcard_v2' }],
    ['me', '“食堂二楼的面还行。宁宁说不能只拍食堂门口，我连菜单拍好了。”这样写，您总不能再说我偷懒。'],
    ['sys', '你写好地址，把卡片交到护士站的代寄袋里，又拍了背面发给老周。手机亮了一下。', { communication: 'sms' }],
    ['zhou', '字写太满了，邮票贴哪儿？菜单那张重发，看不清汤多少钱。', { communication: 'sms', phone: portraits.zhou, sprite: '', effect: { badge: 'c5_postcard_reply' } }],
  ], next, { bg: 'bg_breakroom' })
}
postcard('c5_s2_postcard', 'c5_s2_hub')
postcard('c5_s3_postcard', 'c5_s3_after_hub')
postcard('c5_s5_postcard', 'c5_s5_hub')
chain('c5_seed_pot', [
  ['sys', '你把陶土小盆和底托摆在一起，配套的小袋土放在旁边。两包老钱送的菜种还没开封，你拍张照片，请他看看这个盆能不能用。', { image: 'item_c5_seedpot_v2' }],
  ['qian', '能用。盆底留着孔，别套个袋子把水全兜住。先装好，回县里放室内再下种。', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['me', '我刚才还真想拿袋子接着，怕弄脏窗台。'],
  ['qian', '下面那个托盘就是接水的。你这几天查片子，怎么把盆看成两件了？', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['sys', '你给小盆垫好底托，装上土，把菜种仍封在原袋里。行李又多了一件，回县后能直接摆上窗台。', { effect: { flag: 'c5_seed_pot_ready', badge: 'c5_window_seed' } }],
], 'c5_s5_hub', { bg: 'bg_breakroom' })
ask('c5_s5_report_q', '顾老师问：“回去带新人，你准备先让他看什么？”', [
  { icon: '📊', text: '带上计数演示，让他加一段试试', next: 'c5_s5_report_ok', effect: { flag: 'c5_teach_counts' } },
  { icon: '🔄', text: '带上转方向的演示，让他找那两个目标', next: 'c5_s5_report_help', effect: { flag: 'c5_teach_angles' } },
], { bg: 'bg_pet_control', sprite: portraits.gu })
steps.c5_s5_report_ok = scene('gu', '给他看最开始那张。别先说这里有两个，让他自己多收一段。', { bg: 'bg_pet_control', card: 'c5_reconstruction', effect: { flag: 'c5_report_complete' }, next: 'c5_s5_review_0' })
steps.c5_s5_report_help = scene('gu', '把第一眼和转过去那眼存一起。他要是猜错，就让他自己按一次。', { bg: 'bg_pet_control', card: 'c5_reconstruction', effect: { flag: 'c5_report_complete' }, next: 'c5_s5_review_0' })
chain('c5_s5_review', [
  ['sys', '顾老师把演示和跟班记录装进同一个盒子。扣子有点紧，他按了两次才合上。'],
  ['ning', '别忘了自己的杯子。你们县的师父已经给我发过一次寻杯启事了。'],
  ['me', '他是怕我把杯子留这儿，人倒回去了。'],
  ['sys', '下一班推门进来。你把设备状态和待回的电话交给他，手边的笔刚好写完最后一行。'],
  ['gu', '明天晨会。设备上的问题会问，食堂几楼最好吃先不考。'],
  ['sys', '你收好末班记录，写下“11月15日：晨会”。'],
], 'c5_s5_end', { bg: 'bg_pet_center' })
finish('c5_s5_end', '五次进修值班完成，末班补贴150金币。你可以整理背包、翻书；准备好后再主动参加晨会。', 'c5_shift5_done')

// 晨会后回到日常与带教；父亲回函是可选的五句停留。
chain('c5_epi', [
  ['sys', '11月15日，晨会散了。许建平来窗口核复诊时间。手机还没掏出来，他先把星期几说对了。', { sprite: portraits.xu }],
  ['ning', '下周同一个窗口。上回你打的是总机，这次打单子右下角那个号。', { sprite2: portraits.xu }],
  ['sys', '许建平低头，把右下角的号码放大给你看。原来他已经存好了。', { sprite: portraits.xu }],
  ['xu', '这回都记好了。我去坐会儿，你忙你的。'],
], 'c5_epi_pause', { bg: 'bg_pet_center_day_v2' })
ask('c5_epi_pause', '许建平给你腾了点地方。窗边那把椅子还空着。', [
  { icon: '✉️', text: '坐一会儿，陪他打开回函', next: 'c5_epi_4', cond: { notFlag: 'c5_father_resolved' } },
  { icon: '🚪', text: '和许建平道别，回去收拾行李', next: 'c5_epi_after_0' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.xu })
steps.c5_epi_4 = scene('sys', '县院与当年接收他的外地省院已核对身份、转诊索引和留存记录：许守义1998年转往该院，2001年在当地病逝。交付的旧影像复制件属于他，姓名和登记号都能对应。', { bg: 'bg_pet_center_day_v2', image: 'item_father_film', imageLabel: '许守义｜经核验的旧影像复制件', next: 'c5_epi_5' })
steps.c5_epi_5 = scene('xu', '这次真是父亲那份。我以前总拿一张像他的片子猜，名字都没问清。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_6' })
steps.c5_epi_6 = scene('sys', '老工友家属回函和旧登记相符：许守义转院后暂住工友家，想把病看完再回禾川。2000年寄给儿子的信因迁址退回；2001年的后续记录与家属回函也已核对。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_father_0' })
steps.c5_epi_father_0 = scene('xu', '那年车队换宿舍，我也搬了家。吵完那一架，我出车走了，以为他会回来……他寄信还用着旧地址。复查我还来，找人的事不用再麻烦你了。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_father_6' })
steps.c5_epi_father_6 = scene('sys', '许建平把“这边看完就回去”那封信读了两遍，用手掌压平折痕。他把父亲的回复与自己的复诊单分开装好，起身去找电梯。', { bg: 'bg_pet_center_day_v2', image: 'cg_c5_father_letter_v2', closeup: true, effect: { flag: 'c5_father_resolved', badge: 'c5_found_name' }, next: 'c5_epi_after_0' })
// 旧尾声游标可回到短停留，不靠恢复旧游标补造阅读或奖励。
for (const id of ["c5_epi_7","c5_epi_8","c5_epi_9","c5_epi_father_1","c5_epi_father_2","c5_epi_father_3","c5_epi_father_4","c5_epi_father_5","c5_epi_xu_q","c5_epi_november","c5_epi_address"]) {
  steps[id] = scene('sys', '许建平收好自己的复诊单，父亲的回复仍放在桌边。你在旁边坐下。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_pause' })
}
chain('c5_epi_after', [
  ['ning', '外套、饭盒。你再数一遍。上回你头也不回，差点把饭盒留给我们科了。'],
  ['gu', '带教记录给你，书签也拿一张。宁宁画的探测器环。她说比我画得圆。', { image: 'item_pet_bookmark', imageKind: 'object', effect: { item: 'c5_pet_bookmark', flag: 'c5_gu_gift' } }],
  ['sys', '回宿舍收拾行李时，你收到回函的存档通知。院里保留两版附件，继续追查断网前交出去的副本。', { bg: 'bg_pet_dorm', skipUnlessFlag: 'c5_sms_resolved', next: 'c5_epi_after_5' }],
  ['sys', '回函已经留在院里。宁宁帮你把行李推到门边。', { next: 'c5_epi_after_5' }],
  ['sys', '回函已经留在院里。宁宁帮你把行李推到门边。', { next: 'c5_epi_after_5' }],
  ['sys', '你把老周的便笺和老钱的菜种夹在本子里。拉完行李箱，又伸手摸了一下饭盒。', { bg: 'bg_pet_dorm' }],
  ['sys', '回县后的一个晚上，老周来电。电话那边有学生搬椅子的声音。', { bg: 'bg_office', communication: 'call' }],
  ['zhou', '市院的饭怎么样？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['me', '不错。宁宁说您的寻杯启事写得特别详细。'],
  ['zhou', '学生问我以前为什么不出去。我说想留，他们还在等第二段。', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['me', '然后呢？'],
  ['zhou', '然后让他们搬椅子。你今晚带谁？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['sys', '县院控制室。你挂了电话，把总搁在门后的那把椅子拉到自己旁边。新来的技师探进半个脑袋，手里还攥着一张空白交班表。', { bg: 'bg_ctcontrol_ready', sprite: portraits.trainee }],
  ['trainee', '我来早了？刚才在门口听您说，市院的东西也带回来了？'],
], 'c5_epi_teach_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_epi_teach_q', '你把带回的模体演示打开，给新人让出鼠标。', [
  { icon: '📊', text: '让他试着多加一段计数', next: 'c5_epi_teach_try' },
  { icon: '🔄', text: '让他从另一个方向找目标', next: 'c5_epi_teach_talk' },
], { bg: 'bg_ctcontrol_ready', sprite: portraits.trainee })
steps.c5_epi_teach_try = scene('trainee', '我先加一段？您坐这儿帮我看着。', { bg: 'bg_ctcontrol_ready', next: 'c5_county_counts' })
steps.c5_epi_teach_talk = scene('trainee', '我猜是两个，刚才正好挡住了。能让我换个方向看看吗？', { bg: 'bg_ctcontrol_ready', next: 'c5_county_angles' })
steps.c5_county_counts = scene('me', '这段给你，自己按。', { bg: 'bg_ctcontrol_ready', tool: { kind: 'pet', task: 'counting', title: '让新人加一段计数', prompt: '加一段计数，陪他看看刚才那团灰。', help: '加计数时，模体和重建保持原样。', next: 'c5_county_counts_done' } })
steps.c5_county_angles = scene('me', '能，鼠标归你。', { bg: 'bg_ctcontrol_ready', tool: { kind: 'pet', task: 'spect', title: '让新人多看一个方向', prompt: '增加投影方向，陪他找出重叠的目标。', help: '两个目标始终在原位，换方向可以分开投影。', next: 'c5_county_angles_done' } })
steps.c5_county_counts_done = scene('trainee', '我本来以为那团灰也算一个。下回我先试着多收一段。', { bg: 'bg_ctcontrol_ready', next: 'c5_county_sow' })
steps.c5_county_angles_done = scene('trainee', '原来另一个在后面。要是只看刚才那一眼，我还真看不出来。', { bg: 'bg_ctcontrol_ready', next: 'c5_county_sow' })
steps.c5_county_sow = scene('sys', '交班以后，你找来一个旧饭盒，在底下扎几个孔，把老钱留给科里的那包菜种播下去。盒子摆在县院窗台，另一包还夹在本子里。', { bg: 'bg_office_day', image: 'item_qian_seeds', imageKind: 'object', effect: { flag: 'c5_seed_sown' }, next: 'c5_county_seed_time' })
steps.c5_county_seed_time = scene('sys', '几周后的早晨，新人已经会自己交班了。你把水壶拎到窗边，桌上的手机震了一下。', { bg: 'bg_office_day', next: 'c5_county_seed_text' })
steps.c5_county_seed_text = scene('qian', '我这边出了三棵，你那儿呢？', { bg: 'bg_office_day', communication: 'sms', phone: portraits.qian, sprite: '', next: 'c5_county_sprout' })
steps.c5_county_sprout = scene('sys', '你正想回老钱一句“还没呢”，一低头，窗台上有一小片绿。', { bg: 'bg_office_day', image: 'cg_c5_seed_sprout_plain', imageLabel: '县院窗台｜菜种冒出新芽', closeup: true, cameraMotion: 'push', next: 'c5_done' })
steps.c5_done = scene('sys', '第五章·微光，完', { bg: 'bg_office_day', image: 'cg_c5_seed_sprout_plain', imageLabel: '县院窗台｜菜种冒出新芽', closeup: true, cameraMotion: 'settle', effect: { flag: 'c5_done', badge: 'c5_next_shift' }, end: true })

const badges: TrilogyChapter['badges'] = {
  c5_handover: { name: '钥匙交回', icon: '🗝️', desc: '见证老周正式离岗，收好交接便笺' },
  c5_clock: { name: '赶不上钟的药', icon: '⌛', desc: '完成氟-18半衰期教学观察' },
  c5_true_record: { name: '原记录也留着', icon: '📝', desc: '保留外渗原记录与补充说明' },
  c5_same_place: { name: '同一个位置', icon: '🧩', desc: '完成PET/CT融合位置观察' },
  c5_followup: { name: '下一步找谁', icon: '📞', desc: '把老钱的后续联系安排交到手里' },
  c5_source: { name: '凭编号说话', icon: '🔎', desc: '主动核对数据来源、编号和授权用途' },
  c5_old_message: { name: '来信的人', icon: '✉️', desc: '经核验确认匿名提醒的发信人' },
  c5_two_pockets: { name: '两种信息', icon: '🧩', desc: '完成许建平本次检查，区分摄取与结构信息' },
  c5_sound_source: { name: '提示从哪儿来', icon: '🔔', desc: '核对空走廊提示声的本地定时器来源' },
  c5_connection: { name: '能接上人', icon: '🤝', desc: '主动落实转诊、会诊与回复责任人' },
  c5_found_name: { name: '片上有名字', icon: '🎞️', desc: '领取真正属于许守义的核验旧影像' },
  c5_next_shift: { name: '下一位夜班', icon: '🌙', desc: '完成第五章真正尾声，开始带新人' },
  c5_postcard_reply: { name: '邮票贴哪儿', icon: '📮', desc: '用市院明信片给老周写信，收到他的菜单追问' },
  c5_window_seed: { name: '带回去种', icon: '🌱', desc: '准备育苗小盆，向老钱问清菜种怎么种' },
  c5_pair_line: { name: '先是一条线', icon: '↔️', desc: '观察时间窗与符合配对怎样产生响应线' },
  c5_projection_turn: { name: '转过去才分开', icon: '🔄', desc: '用同一模体追踪SPECT多角度投影、正弦图与断层' },
  c5_counted_source: { name: '同样也会抖', icon: '📊', desc: '累计同一发射分布，观察计数涨落与重建噪声' },
}
const cards: TrilogyChapter['cards'] = {
  c5_timing: { title: '一份药的三个时间', body: '校准、注射、采集是不同时间点。记录实际发生时间，才能核对衰变与定量信息。' },
  c5_radiation: { title: '进入哪个区域', body: '核医学涉及放射性药物、工作人员和患者区域安排；按中心培训和规定使用。进修证本身不是操作许可。' },
  c5_half_life: { title: '氟-18与110分钟', body: '氟-18的物理半衰期约110分钟。同一份活度经过一个半衰期约剩一半，两个约剩四分之一。' },
  c5_annihilation: { title: '一对光子', body: '正电子与电子湮灭常产生一对近乎相反方向的511keV光子。符合探测提供响应线信息，图像还需要重建和校正。' },
  c5_extravasation: { title: '外渗要留下记录', body: '注射外渗影响实际进入体内的示踪剂分布，可能影响图像及SUV。保留真实记录，交医师评估，不用虚构参数补平。' },
  c5_fusion: { title: '亮点与位置', body: 'PET提供摄取分布，CT提供解剖位置并用于衰减校正。呼吸与运动可能导致错位；复核原图和多平面，不能靠拖动宣称运动已消除。', image: 'pet_fusion' },
  c5_uptake: { title: '发亮不等于癌', body: 'FDG摄取可见于正常生理活动、炎症及某些肿瘤。摄取不高也不能排除所有病变，须结合临床、形态和既往检查。', image: 'pet_lung' },
  c5_data_source: { title: '资料从哪里来', body: '来源、批次、时间、首版提案、原授权与合作结算分别核对。由独立保管方确认原件，才能查清技术发起与后续使用；登录账号或一人的供述不能单独替代这些记录。' },
  c5_offline: { title: '断网以后查什么', body: '断网停止了后续外传，但此前接收的副本可能仍在。核查接收方、使用范围与衍生内容，同时保留本地证据。' },
  c5_ai: { title: '辅助不是落款', body: '自动分区与数值计算须复核位置、技术质量和适用范围。辅助结果不能替代医师结合临床资料签发报告。' },
  c5_suv: { title: 'SUV不是一条生死线', body: 'SUV是半定量摄取指标，受采集时间、活度记录、血糖、重建与技术质量等影响。不存在能解决所有病人的单一癌症阈值。', image: 'pet_neck' },
  c5_delayed: { title: '多等一会也可能没答案', body: '医师可根据具体问题安排延迟显像。同日变化仍须结合整体资料，不把升高、降低或不变直接等同确诊。' },
  c5_referral: { title: '检查之后的那一格', body: '会诊与转诊要明确资料补充、预约、结果回复、异常联络及取消后的返回安排。设备采购另需结合需求和运行能力评估。' },
  c5_emission: { title: '源在身体里面', body: '核医学把核素标记在药物上，观察它在体内的分布；探测器接收体内发出的光子。CT主要测量外部X射线穿过人体后的衰减，二者的投影含义不同。' },
  c5_sources: { title: '药物从哪里来', body: '医用核素可来自反应堆、回旋加速器或核素发生器。发生器从较长寿命母核产生的短寿命子核中分离所需核素。核素给出可探测信号，标记药物参与的体内过程决定观察什么功能。' },
  c5_gamma_chain: { title: '一闪，变成一格', body: 'γ相机的准直器先限制入射方向；闪烁晶体把γ光子的能量转为可见光，光电倍增管把光信号变为电信号，定位电路确定事件位置。多个事件在像素中累计成图。' },
  c5_collimator: { title: '孔里留下的方向', body: '机械准直器建立方向与图像位置的对应关系。孔的长度和宽度等几何条件影响接受方向、灵敏度与分辨率；方向选得严格，通常也会少收一些计数。' },
  c5_spect: { title: '多角度，拼出断层', body: 'SPECT在不同角度用γ相机接收发射光子。各角度形成投影，以角度和探测位置组织成正弦图，再用滤波反投影或迭代法估计体内核素分布。' },
  c5_coincidence: { title: '两端亮了，还不是一个点', body: '同次湮灭的两光子被一对探测器接收，可形成响应线LOR。常规符合探测约束的是一条线；散射会改变方向，随机符合则把不同湮灭的光子配在一起。' },
  c5_counting: { title: '同样测量，数目也会变', body: '放射性衰变是随机过程。相同条件下的计数围绕平均值涨落，符合泊松统计；累计更多有效计数可减小相对涨落，但不会自动修复运动、错位或错误的物理模型。' },
  c5_reconstruction: { title: '投影要先变成分布', body: '滤波反投影把各方向投影先滤波再反投影；迭代法从当前分布估计投影并比较实测数据，逐次修正。同一份测量可以换重建方法，没有再次让患者进扫描床。' },
  c5_attenuation: { title: '发出来，不一定到得了', body: '体内发出的光子经过组织可能被衰减或散射，外部计数不是核素浓度的直接复印。PET/CT利用CT信息进行衰减校正，同时用CT帮助解剖定位。' },
}
const book: TrilogyChapter['book'] = [
  { title: '01｜源放在哪里', body: 'X射线成像用体外射线源看衰减；核医学引入标记药物，接收体内发出的光子，估计药物与核素的分布。' },
  { title: '02｜核素与药物', body: 'α、β与γ是不同衰变形式。PET利用β+衰变后正电子湮灭的一对光子；常见单光子显像利用γ发射体。核素给出信号，标记药物参与体内过程。' },
  { title: '03｜一半，再一半', body: '密封瓶内的氟-18约110分钟剩一半活度，220分钟剩四分之一。1 Bq表示平均每秒1次衰变。药物进入体内后，如果还有生物清除，体内活度通常会降得更快，此时有效半衰期短于物理半衰期。' },
  { title: '04｜三条来路', body: '反应堆、回旋加速器和核素发生器都可提供医用核素。发生器从母核衰变产生的子核中分离所需核素；半衰期和供应时间影响安排。' },
  { title: '05｜一对511keV光子', body: '正电子失去动能后与电子湮灭，常产生两光子，各约511keV、方向近乎相反。PET接收的是湮灭光子，不是直接拍下正电子。' },
  { title: '06｜响应线', body: '一对探测器近乎同时接收到同次湮灭光子，约束出一条响应线LOR。只有这一对读数，还不能确定线上哪个位置发生了湮灭。' },
  { title: '07｜配错的一对', body: '真符合来自同次湮灭且未散射；散射符合偏离原方向；随机符合把不同湮灭的光子配成一对。时间与能量信息帮助筛选，仍需相应校正。' },
  { title: '08｜亮处的来由', body: 'FDG与葡萄糖代谢相关。正常组织、生理活动、炎症和某些肿瘤均可出现摄取；颜色是显示映射，不是病理名称。' },
  { title: '09｜γ相机的四段', body: '准直器限定方向，闪烁晶体产生可见光，光电倍增管转换并放大信号，定位电路把事件落到图像位置。事件累计形成分布图。' },
  { title: '10｜孔和方向', body: '机械准直器让合适方向的光子通过。孔的宽度和长度等几何条件影响分辨率与灵敏度，接收更多不一定更能分开相邻目标。' },
  { title: '11｜能量窗口', body: '闪烁事件还带有能量信息。设置能量窗口有助筛掉部分不合适的事件，窗口本身不能重新创造被拒绝的有效计数。' },
  { title: '12｜从角度到断层', body: 'SPECT每个角度取得一幅发射投影，把同一横断面的角度和探测位置组织成正弦图，再重建核素分布。单一投影里的重叠不等于同一个位置。' },
  { title: '13｜解剖与功能', body: '同次PET/CT把摄取分布与解剖结构对应。胸腹交界处的呼吸差异会造成融合错位，要回原图与多平面确认。' },
  { title: '14｜光子在途中', body: '体内光子到达探测器前可能衰减或散射。PET/CT利用CT数据进行衰减校正，不能把未经校正的体外计数直接当核素浓度。' },
  { title: '15｜SUV的条件', body: 'SUV是半定量摄取指标，受活度、采集时间、血糖、重建和技术质量等影响。它不能单独把所有病灶分成良性和恶性。' },
  { title: '16｜模态仍各有用途', body: 'CT提供解剖和衰减信息；MRI提供另一类结构与组织对比，PET提供摄取信息。PET/CT与PET/MR的配合方式及适用问题需要分别理解。' },
  { title: '17｜同样条件也会涨落', body: '衰变事件是随机的。重复测量同一放射源，计数围绕平均值上下变化，符合泊松统计；相对涨落会随有效累计计数增加而减小。' },
  { title: '18｜累计的取舍', body: '多收集有效事件有助减轻计数噪声，但时间、运动与其他误差仍有取舍。计数不同于活度：探测效率、衰减和测量时间也影响读数。' },
  { title: '19｜同一份投影，重新估计', body: '滤波反投影先对投影滤波再反投影；迭代法比较预测投影与实测数据逐次修正。换重建方法不等于重新向患者采集。' },
  { title: '20｜不是无限小的点', body: '正电子在湮灭前有行程，光子方向也并非严格180°。TOF用到达时间差进一步约束响应线上的区段，不会把有限分辨率变成一个无误差的点。' },
]
const quiz: TrilogyChapter['quiz'] = [
  // 活度与衰变
  { q: '密封的氟-18源校准时活度为8 MBq。约220分钟后，活度最接近多少？', options: ['4 MBq', '2 MBq', '1 MBq', '0.5 MBq'], answer: 1, explain: '约110分钟减半，220分钟经过两次减半，8变4再变2。' },
  { q: '活度计显示某样品为1 Bq，这个数描述什么？', options: ['每克样品平均有一个核发生衰变', '探测器在一分钟内收到一个事件', '平均每秒发生一次核衰变', '一个光子向样品沉积了1焦耳能量'], answer: 2, explain: 'Bq按单位时间的核衰变次数计。检测到多少事件还受探测条件影响。' },
  { q: '同一份校准源保持原样，只把探测器往后挪。读数变少了，哪种解释合适？', options: ['探测器接到的份额变小，源的活度并未随移动改变', '源的半衰期缩短了', '接收的每个光子能量都按距离下降', '源的活度按距离立刻下降'], answer: 0, explain: '远处的探测器通常接到更小一部分发射光子。源本身仍按同样的衰变规律变化。' },
  { q: '同一种核素一份在密封瓶里，一份在体内还会被逐渐清除。哪一份的活度更早降至一半？', options: ['密封瓶中的一份', '一定同时', '要看哪台机器的计数更多', '有生物清除的体内那份'], answer: 3, explain: '体内一份同时受物理衰变和生物清除影响，所以有效半衰期更短。' },
  // 湮灭、符合与空间约束
  { q: 'PET环在两端探测到一对未散射的湮灭光子。两颗光子的典型能量分别是多少？', options: ['约140 keV和140 keV', '约511 keV和511 keV', '约511 keV和1022 keV', '约1022 keV和1022 keV'], answer: 1, explain: '正电子与电子湮灭通常产生方向近乎相反、各约511 keV的两个光子。' },
  { q: '一次真符合只保存了两端探测器的编号，暂时没有飞行时间信息。用这条记录能画出什么？', options: ['沿患者体表的一条圆弧', '两探测器正中间唯一确定的一点', '连接两端的响应线', '与两端连线垂直的一条线'], answer: 2, explain: '真符合把湮灭位置约束在两端连线附近。一次记录不能定出线上哪个点，还要汇集许多条响应线。' },
  { q: '工作站把来自两次不同湮灭的两个光子配成一对，因为两者到得很近。这是什么？', options: ['随机符合', '散射符合', '真符合', '只记录了单个光子'], answer: 0, explain: '两个光子来自不同湮灭，即使过了时间窗，也形成的是随机符合。' },
  { q: '同一次湮灭的一个光子撞到组织，改变方向后仍被接受。连两端探测器时，最可能发生什么？', options: ['得到真实方向的两条线', '两探测端的中点随即成为真实发射点', '正确的线只会变短，不会改变方向', '得到的响应线可能偏离湮灭位置'], answer: 3, explain: '光子的飞行方向改变了。光子仍能被记录，但按探测器位置连出的线可能偏了。' },
  // γ相机与SPECT
  { q: '同一台γ相机换成孔宽相同、孔更长的准直器。固定观察方向下通常有什么变化？', options: ['容许的方向更宽，计数更多', '容许的方向更窄，通过计数通常更少', '光电倍增管会因而给出更大的增益', '相同源会使全部读数原样保持'], answer: 1, explain: '长孔更容易挡住斜着来的光子，保住更多方向信息也会牺牲一部分灵敏度。' },
  { q: '在γ相机里，进入探头的γ光子怎样变成后面的电脉冲？', options: ['准直孔先发光，再由晶体放大光', '光电倍增管先裁掉斜射光子，再由准直器生成电信号', '闪烁晶体先产生可见光，光电倍增管再转换并放大信号', '先靠相机转动使光子减速，再由床边探头测电压'], answer: 2, explain: '方向筛选之后，闪烁晶体把沉积的能量变成可见光，光电倍增管接着把光转成可测信号。' },
  { q: 'γ相机接到一个能量明显偏离光峰的事件。能量窗主要帮忙做什么？', options: ['筛去可能散射的部分事件', '直接算出事件在深度方向的位置', '为缺失的角度生成新投影', '补偿源在等候期间的衰变'], answer: 0, explain: '能量窗按事件能量筛选。部分散射光子损失了能量，可以借此减少它们对图像的影响。' },
  { q: '两个模体目标从正面拍时正好叠在一起。哪种操作有助于把它们在断层中分开？', options: ['把正面投影放大', '只用同一方向多拍几次并平均', '把正面投影的灰度窗调窄', '从多个不同方向收集投影再重建'], answer: 3, explain: '换方向能得到补充的位置线索。合用多角度投影可以估计两处目标所在的断层。' },
  // PET/CT、摄取与计数
  { q: '两处组织在CT上看着相似，但其中一处FDG摄取更高。PET的差别主要来自什么？', options: ['这两处在CT上的X射线衰减分布', '这两处与葡萄糖代谢相关的示踪剂摄取不同', '两处距离检查床边缘的差别', 'PET把CT的灰度用彩色画了一遍'], answer: 1, explain: 'FDG摄取反映与葡萄糖代谢相关的活动。CT与PET提供的是两类互补信息。' },
  { q: '胸腹交界的融合图把亮点叠到器官边缘。想弄清位置，先看哪组信息？', options: ['只看最亮层的SUV', '只看采集开始时间', '同次CT的器官轮廓，再对照PET原图和相邻层', '先把融合图调到最亮'], answer: 2, explain: '先用CT定位，再对照PET和相邻层确认。呼吸差异可能让两个图层错开。' },
  { q: 'PET重建除了需要对应的解剖位置，为什么还会用到同一次CT？', options: ['估计不同组织让多少湮灭光子在途中损失', '让PET先把所有病灶的性质确定下来', '用CT衰减相同判定PET摄取相同', '通过CT补齐配对中没接到的单个光子'], answer: 0, explain: 'CT提供组织衰减的信息，可用于PET衰减校正。同一次CT也帮助把亮点放回解剖位置。' },
  { q: '用同样条件对固定模体累计更多有效计数，重建和显示尺度都保持不变。一般会怎样？', options: ['核素的物理半衰期变短', '相对计数涨落会更大', '位置错配会同时自动消失', '相对计数涨落减小，弱结构较容易辨认'], answer: 3, explain: '泊松计数的标准差随平均计数的平方根增加，所占比例下降，所以累计更多事件通常能让图像更稳定。' },
]

function adapt(id: string, step: TrilogyStep, state: GameState): TrilogyStep {
  const f = state.flags
  const fatherReplyAvailable = (f.c3_xu_query_started || f.c4_father_transfer || f.c5_father_applied) && !f.c5_father_resolved
  if (id === 'c5_apply_0' && f.c4_nuclear_training_ready) return { ...step, text: '2028年11月，县院。市院那边提醒你明天报到。你合上值班本，起身回去收拾行李。', next: 'c5_training_depart_0' }
  if (id === 'c5_apply_0' && state.dlc?.ch4?.chapter?.done) return { ...step, text: '2028年10月，县院。你送走一位去市院做PET/CT复查的患者。他问了两遍该去哪栋楼。你回办公室翻出上回在市院写过的本子，把核医学中心的电话也记在后面。' }
  if (id === 'c5_training_depart_0' && f.c4_nuclear_training_ready) return { ...step, text: '2028年11月2日下午。此前确认的进修安排明天开始：澜江市三甲医院核医学中心，两周、五次跟班。县院替班、带教联系人和宿舍都已落实，你把车票放进透明袋，拉好行李箱的拉链。' }
  if (id === 'c5_pro_note_0' && f.c2_payoff_zhou_cup) return { ...step, text: '纸上是设备交接联系人和保养要点。老周看你拿着以前他送的杯子：“还没丢，挺好。”你把便笺夹进随身本。' }
  if (id === 'c5_pro_receiving_0' && f.zhou_truth) return { ...step, text: '急诊护士领来一位穿旧外套的老人。你认出他是2024年老周照顾过的那位。今天申请单夹着临时身份条码，证件栏还等着补齐。' }
  if (id === 'c5_s2_0' && state.dlc?.dr?.served?.includes('p_qian')) return { ...step, text: '11月5日下午。老钱还是提着那只片袋，比你在县院DR白班见到的时候又鼓了一层。宁宁给他挪来椅子。' }
  if (id === 'c5_s2_1' && state.dlc?.dr?.served?.includes('p_qian')) return { ...step, text: '是你啊。上回那张片子还在底下压着呢。今天的单子我倒找不着了。', voice: undefined }
  if (id === 'c5_s2_result_4' && f.c5_qian_sorted) return { ...step, text: '老钱自己翻到你刚才理好的新片夹层，把联系单放在最前面。他又从袋底翻出两包菜种，往你手上一放。' }
  if (id === 'c5_s3_meeting_0' && f.data_audit) return { ...step, text: '你记得三年前会上说过要核查。成像工作收班后，顾老师拿来院方与独立档案员核过的简要回函，小雷在远程窗口等着。' }
  if (id === 'c5_s3_sms_0' && f.c2_terminal_sms_seen) return { ...step, text: '你留下的旧短信号码、时间与厂家旧工作号登记对上了，确实是雯雯。你们按登记接通她的电话。' }
  if (id === 'c5_s3_sms_1' && f.c3_wen_copy_kept) return { ...step, text: '喂，听得见吗？两条是我发的。前年让你们留核对联，也是怕回收带走本地回执。两版用途附件我这次都交齐了。' }
  if (id === 'c5_s3_late_0' && f.c5_s3_ning_done) return { ...step, text: '幸好教具没放微波炉里。饺子也热好了，顾老师那份你先拿去。' }
  if (id === 'c5_s4_clinical_0' && f.c4_neck_followup) return { ...step, text: '许先生，县里单独转过来的左颈资料我看了。后来的随访还看得见那几处改变，今天就顺着这条往下查。' }
  if (id === 'c5_s4_father_0' && f.c4_father_transfer) return { ...step, text: '县里核到了父亲的转诊存根。我把名字写清了，许守义。材料都带着，您能陪我去问一句吗？' }
  // Older local drafts could bring this cursor forward before the PET case.
  if (id === 'c5_s4_archive_after' && !f.c5_xu_exam_done) return { ...step, text: '回执收好了，许建平和你回候诊区。', next: 'c5_s4_hub' }
  if (id === 'c5_s5_counting_done' && f.c5_qian_followed) return { ...step, next: 'c5_s5_dusk_0' }
  if (id === 'c5_s5_qian_1' && f.c5_qian_sorted) return { ...step, text: '我跟转诊的医生说上话了。按你排的年份拿过去的，他一伸手就抽出今年那张。回去老伴问我，你这袋子什么时候这么整齐了？' }
  if (id === 'c5_s5_qian_2' && !f.c5_qian_gift) return { ...step, text: '这回知道该找谁了。有事您再按单子上的号码联系。' }
  if (id === 'c5_s5_qian_3' && !f.c5_qian_gift) return { ...step, text: '好。我留了点菜种给你，托去市院的亲戚带一包给护士站。回县里找个旧饭盒种就行。' }
  if (id === 'c5_s5_qian_3' && f.c5_seed_pot_ready) return { ...step, text: '你那个盆我记得。回县了放屋里，底下那只托别忘，省得浇一回水擦一回窗台。' }
  if (id === 'c5_epi_3' && fatherReplyAvailable) return { ...step, text: '复诊我记好了。窗口还给了我父亲的回函，你能陪我坐一会儿吗？' }
  if (id === 'c5_epi_pause' && !fatherReplyAvailable) return { ...step, text: '你朝许建平摆摆手，回去找顾老师和宁宁道别。', choices: undefined, next: 'c5_epi_after_0' }
  if (id === 'c5_epi_5' && f.mystery_told) return { ...step, text: '这回名字和登记号都对上了。我不用再拿你说的那张无名片猜是谁。' }
  if (id === 'c5_epi_after_5' && !f.c5_qian_gift) return { ...step, text: '行李箱合上。你把观察本、书签与老周的便笺放在不同夹层。两周进修结束了。' }
  if (id === 'c5_epi_after_13' && f.c5_teach_angles) return { ...step, next: 'c5_epi_teach_talk' }
  if (id === 'c5_epi_after_13' && f.c5_teach_counts) return { ...step, next: 'c5_epi_teach_try' }
  if (id === 'c5_county_sow' && f.c5_seed_pot_ready && f.c5_qian_gift) return { ...step, text: '下了班，你把带回来的陶土盆摆上窗台，垫好托盘，播下老钱留给科里的那包籽。他说得对，这回水没顺着窗台往下淌。', image: 'item_c5_seedpot_v2' }
  if (id === 'c5_county_sow' && !f.c5_qian_gift) return { ...step, text: '宁宁托回县的同事带来老钱留在护士站的一小包菜种。交班以后，你找只旧饭盒扎了孔，把籽播在窗台上。' }
  if (id === 'c5_done' && !f.c5_seed_sown) return { ...step, bg: 'bg_ctcontrol_ready', image: '', closeup: false, text: '打卡机响了一声。你把旁边的椅子拉开，让新人坐下。' }
  if (id === 'c5_county_sprout' && f.c5_seed_pot_ready && f.c5_qian_gift) return { ...step, text: '你正想回老钱一句“还没呢”，却看见陶土盆边挤着两片绿。窗台干干净净，托盘里还有一小圈水。', image: 'cg_c5_seed_sprout_pot' }
  if (id === 'c5_done' && f.c5_seed_pot_ready && f.c5_qian_gift) return { ...step, image: 'cg_c5_seed_sprout_pot' }
  return step
}

export const CH5: TrilogyChapter = {
  id: 'ch5', title: '微光', subtitle: '核医学篇 · 两周进修，五次跟班', icon: '✨', year: 2028,
  equipment: 'γ相机 / SPECT / PET-CT · 发射、探测与重建', background: 'bg_pet_center',
  shifts: [
    { id: 'c5_shift1', title: '第一班 · 赶不上钟', subtitle: '进修出发、交接与示踪剂订单', date: '2028年11月3日 · 晚班', start: 'c5_apply_0', checkinAt: 'c5_s1_0', background: 'bg_office_day' },
    { id: 'c5_shift2', title: '第二班 · 环上的一对', subtitle: '老钱的PET，符合探测与同次融合', date: '2028年11月5日 · 下午门诊', start: 'c5_s2_0', background: 'bg_pet_center_day_v2' },
    { id: 'c5_shift3', title: '第三班 · 一个影子，两个目标', subtitle: 'γ相机接收链，SPECT投影与断层', date: '2028年11月8日 · 下午跟班', start: 'c5_s3_0', background: 'bg_pet_control_day_v2' },
    { id: 'c5_shift4', title: '第四班 · 下次几点来', subtitle: '许建平的PET/CT，衰减校正与定量', date: '2028年11月11日 · 下午至傍晚', start: 'c5_s4_0', background: 'bg_pet_center_day_v2' },
    { id: 'c5_shift5', title: '第五班 · 数够了没有', subtitle: '计数涨落、同源重建与回县带教', date: '2028年11月14日 · 下午交接', start: 'c5_s5_0', background: 'bg_pet_center_day_v2' },
  ],
  steps, afterQuiz: 'c5_epi_0',
  characters: {
    sys: { name: '', color: '#cbd5e1' }, me: { name: '你', color: '#86efac' },
    zhou: { name: '老周', color: '#fcd34d', sprite: portraits.zhou },
    tang: { name: '小唐', color: '#f9a8d4', sprite: portraits.tang },
    lei: { name: '小雷', color: '#a5b4fc', sprite: portraits.lei },
    fan: { name: '老范', color: '#fdba74', sprite: portraits.fan },
    director: { name: '科主任', color: '#fde68a', sprite: portraits.director },
    gu: { name: '顾老师 · 核医学医师', color: '#7dd3fc', sprite: portraits.gu },
    ning: { name: '宁宁 · 中心护士', color: '#c4b5fd', sprite: portraits.ning },
    han: { name: '韩经理 · 数据服务项目负责人', color: '#fca5a5', sprite: portraits.han },
    xu: { name: '许建平', color: '#e2e8f0', sprite: portraits.xu },
    qian: { name: '老钱', color: '#bef264', sprite: portraits.qian },
    wen: { name: '雯雯 · 厂家销售', color: '#f0abfc', sprite: portraits.wen },
    elder: { name: '老人', color: '#d6d3d1', sprite: portraits.elder },
    trainee: { name: '新来的进修技师', color: '#99f6e4', sprite: portraits.trainee },
  },
  badges, cards, book, quiz, adapt,
  shopItems: [
    { id: 'c5_postcard', name: '市院银杏明信片', price: 25, desc: '空档时写给老周，告诉他市院的饭到底怎样。', image: 'item_c5_postcard_v2', use: 'c5_postcard_used', lastShift: 4 },
    { id: 'c5_seed_pot', name: '育苗小盆', price: 45, desc: '收到老钱菜种后，最后一班可请他讲讲怎么用，带回县里种。', image: 'item_c5_seedpot_v2', use: 'c5_seed_pot_used', lastShift: 4 },
  ],
  assets: [...new Set([
    'bg_retirement', 'bg_office', 'bg_office_day', 'bg_breakroom', 'bg_corridor', 'bg_pet_center', 'bg_pet_control', 'bg_pet_uptake', 'bg_pet_dorm', 'bg_ctcontrol_ready',
    ...Object.values(portraits), 'char_new_trainee', 'pet_lung', 'pet_fusion', 'pet_neck',
    'item_father_film', 'item_zhou_note', 'item_qian_seeds', 'item_pet_bookmark',
    'bg_pet_center_day_v2', 'bg_pet_control_day_v2', 'bg_pet_uptake_day_v2',
    'cg_c5_zhou_handoff_v2', 'cg_c5_record_confrontation_v2', 'cg_c5_father_letter_v2', 'cg_c5_training_notice_v3',
    'cg_c5_seed_sprout_plain', 'cg_c5_seed_sprout_pot',
    'item_c5_postcard_v2', 'item_c5_seedpot_v2',
    'ch2_pixel_char_m', 'ch2_pixel_char_f',
  ])],
}
