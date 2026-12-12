import type { GameState, Choice } from './types'
import type { TrilogyChapter, TrilogyStep } from './trilogy-types'
import { hash } from './trilogy-order'

/* 第五章 · 微光。五次跟班沿核医学物理→γ相机/SPECT→PET→计数与重建推进。
 * 人物旧线在可选空档收束；临床不确定仍由医师处理。
 * 所有公共循环、输入保护、经营、存档、随机五题及凭证由共享运行时提供。 */
const portraits: Record<string, string> = {
  zhou: 'ch2_pixel_char_zhou', tang: 'ch2_pixel_char_tang', lei: 'ch2_pixel_char_lei',
  fan: 'ch2_pixel_char_fan', director: 'ch2_pixel_char_director',
  gu: 'char_pet_doctor', ning: 'char_pet_nurse', han: 'char_han',
  xu: 'ch2_pixel_pat_mystery', qian: 'pat_qian', trainee: 'char_new_trainee',
  wen: 'char_wen', elder: 'pat_oldman',
  daughter: 'pat_c5_traveler', mother: 'pat_c5_mother',
  chen: 'pat_c5_breakfast', coach: 'pat_c5_coach',
  wu: 'char_c5_wu',
  lin: 'pat_c5_lin', jun: 'pat_c5_jun', qin: 'pat_c5_qin', rib: 'pat_c5_wu_rib',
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
function shopStop(action: string): Choice {
  return { icon: '🛒', text: `**小卖部**：${action}`, next: '@shop' }
}
function detour(text: string, next: string, flag: string): Choice {
  const icon = text.startsWith('休息室') ? '☕' : text.startsWith('走廊') || text.startsWith('宿舍') ? '🚪' : '📁'
  return { icon, text, next, cond: { notFlag: flag, ap: 1 }, effect: { ap: -1 }, disabledReason: '行动力不足；可在小卖部喝咖啡，或继续值班。' }
}
function finish(id: string, text: string, flag: string, bg = 'bg_pet_dorm') {
  steps[id] = scene('sys', text, { bg, effect: { gold: 150, flag }, end: true })
}

// 第四章只留下进修愿望。报名、出发和送行都在第一班打卡前。
chain('c5_apply', [
  ['sys', '2028年10月，县院。陈伯从市院打来电话。他去核医学门诊问检查的事，连问三个人，三个人都把他指到了核磁室。', { communication: 'call', phone: portraits.chen }],
  ['me', '主任，市院核医学中心招两周的进修生，我想去。咱们往那儿送了这么多人，我连人家门朝哪开都不知道。'],
  ['director', '行，跟小吴换好班。回来给我画张图，上回我也走错了。'],
], 'c5_training_depart_0', { bg: 'bg_office_day' })
chain('c5_training_depart', [
  ['sys', '11月2日下午。澜江市三甲医院的通知到了。明天报到，两周跟五个班。你把车票夹进本子。', { image: 'cg_c5_training_notice_v3', imageLabel: '核医学进修出发｜通知、车票与行李', closeup: true }],
  ['me', '核医学中心，门诊楼背后……怎么背后还有两栋楼？'],
  ['sys', '小吴发来替班表，紧跟着又催了一句。“快来，老周这桌的饺子要没了。”', { communication: 'sms', phone: portraits.wu }],
], 'c5_pro_0', { bg: 'bg_office_day' })

// 出发前：老周完成交接；第一班不会把退休聚餐错算成第二次班后结算。
chain('c5_pro', [
  ['sys', '当晚，科里给老周送行。小唐端着最后一盘饺子进门，大家把空盘往中间摞了摞。', { bg: 'bg_retirement', sprite: portraits.tang, sprite2: portraits.zhou }],
  ['tang', '饭还热着，快吃。周老师，您这回可别明早又跑回来拿充电器。', { voice: 'vox_trilogy_tang_v2', sprite2: portraits.zhou }],
  ['zhou', '来了？茶还热着。充电器拿了，醋还没给我。', { voice: 'vox_trilogy_zhou_v2', sprite2: portraits.tang }],
  ['fan', '周老师，等你去**田头技术大学**上课，让学生给你拍张照。上回发群里的全是空椅子。'],
  ['zhou', '我一举手机，他们全趴下了。你来拍试试。'],
  ['director', '先把交接讲清楚。周老师，明天要是还有人打你电话，你就报我分机。', { voice: 'vox_trilogy_director_v2' }],
  ['sys', '散席后，你陪老周去主任办公室交钥匙。靠墙的铁柜里，还有他最后一点东西。老周拧了拧，柜门卡住了。', { bg: 'bg_office' }],
  ['zhou', '往上提。对，就这儿。修了三回锁，回回都没修到合页上。'],
  ['sys', '柜门一开，掉出几张旧排班表。最底下压着一份手写的情况说明。'],
  ['zhou', '那年有个老人拍了片，登记本上没名字。是我漏的。这个你夹回交接本，别跟废纸一块儿扔了。'],
  ['sys', '他在交接单上签完字，摘下钥匙，推到你面前。钥匙底下还压着张便笺。'],
  ['zhou', '报修电话都在背面。哎，你把最后一行也念念。', { giftTo: 'zhou' }],
], 'c5_pro_q', { bg: 'bg_retirement' })
ask('c5_pro_q', '纸条的最后一行写着：“早餐别总吃泡面。”你把它折好。', [
  { icon: '🍜', text: '「市院食堂好不好吃，等我回来告诉您。」', next: 'c5_pro_food' },
  { icon: '🪑', text: '「以后带学生，不许只让人自己想。」', next: 'c5_pro_student' },
], { bg: 'bg_office', sprite: portraits.zhou, image: 'item_zhou_note' })
steps.c5_pro_food = scene('zhou', '你先拍菜单。别只拍食堂门口。', { bg: 'bg_office', next: 'c5_pro_note_0' })
steps.c5_pro_student = scene('zhou', '那你教我，学生问起来我该怎么说？……算了，你先去市院。替我拍张菜单。', { bg: 'bg_office', next: 'c5_pro_note_0' })
chain('c5_pro_note', [
  ['sys', '你把便笺往胸前口袋里一揣。老周又朝柜子里看了一眼。', { bg: 'bg_office', effect: { item: 'c5_zhou_note', flag: 'c5_zhou_departed', badge: 'c5_handover' } }],
  ['zhou', '明早……是小吴接班吧？'],
  ['me', '嗯。您今晚可以把五点半那个闹钟关了。'],
  ['sys', '老周摸出手机，划了两下，又把它揣回去。'],
], 'c5_pro_receiving_0', { bg: 'bg_office' })
chain('c5_pro_receiving', [
  ['sys', '快到门口，一位老人迎面走来，手里的急诊申请单上贴着临时条码。', { bg: 'bg_corridor', sprite: portraits.elder, sprite2: portraits.tang }],
  ['elder', '我找周医生。证件没带齐，上回他让我坐这儿等。'],
  ['me', '我带您过去。小唐，急诊给的号在这儿，帮我找支粗点的笔。', { sprite2: portraits.elder }],
  ['sys', '你把号码写在纸条上，跟申请单对了一遍。小唐已经拨通了急诊的电话。'],
  ['tang', '嗯，人到了。等会儿你们来接，还是我送过去？', { sprite2: portraits.elder }],
  ['elder', '能不能写在这儿？我一掏口袋，纸条就跟着掉。'],
  ['sys', '老人翻开随身的小本子。你把号码抄在第一页。小唐接过申请单，老周端着杯子站在一旁。', { image: 'cg_c5_zhou_handoff_v2', closeup: true, cameraMotion: 'settle' }],
  ['zhou', '行。那我可真走了啊。'],
  ['sys', '你抬起头，门已经合上了。小唐捂住听筒，往桌上一指。老周的醋碟还搁在那儿。'],
], 'c5_arrival_0', { bg: 'bg_corridor' })
chain('c5_arrival', [
  ['sys', '第二天一早，刚到休息室拿行李，小唐就塞给你一盒饺子。掀开盖子，里面还粘着一小袋醋。'],
  ['sys', '午后，澜江市三甲医院。你绕着门诊楼走了一圈，又看见刚才那排蓝椅子。', { bg: 'bg_pet_center_day_v2' }],
  ['sys', '第二圈，你总算从两栋楼的夹缝里看见了**核医学中心**。左边通 PET/CT，右边通 SPECT/CT。你在本子上画了个歪歪扭扭的箭头。'],
  ['sys', '办完报到，你正准备去宿舍放行李。一个姑娘拖着箱子走过，停了停，又原路拖回来。', { sprite: portraits.daughter }],
  ['sys', '傍晚回到中心，护士站的人领你走了一遍候诊区和摄取区。路过那排蓝椅子时，你特意往回看了一眼。', { bg: 'bg_pet_center' }],
  ['sys', '18:10。你把进修证翻到正面，排到打卡机前。'],
], 'c5_s1_0', { bg: 'ch2_bg_breakroom_day' })

// 第1班：新地方、示踪剂订单、设备原理。资料间两件独立事项可免费返回。
chain('c5_s1', [
  ['sys', '11月3日傍晚。护士站那阵穿堂风差点把名单掀走。一个护士伸手按住，旁边夹着本子的医生朝你招了招手。', { sprite: portraits.gu, sprite2: portraits.ning }],
  ['gu', '总算来了！刚才看你跟着“核磁”的牌子走，喊你也没听见。', { sprite2: portraits.ning }],
  ['ning', '顾老师，您就别笑人家了。咱这儿两栋楼，门口都摆着一排蓝椅子。', { sprite2: portraits.gu }],
  ['me', '下回再有人问我怎么来，我直接给他画那排蓝椅子。'],
  ['gu', '得画背面。从正面看，箭头指着停车场。'],
  ['sys', '药房来电。明早送药的车要晚到。宁宁把名单往你这边推了推，拿起电话挨个联系。', { sprite: portraits.ning }],
], 'c5_s1_hub', { bg: 'bg_pet_center' })
ask('c5_s1_hub', '药房在核对明早能送到的活度。趁等电话的工夫，去哪儿转转？', [
  shopStop('看看市院都卖些什么'),
  { icon: '📁', text: '资料间：看看交接资料', next: 'c5_s1_archive', cond: { notFlag: 'c5_archive_entered', ap: 1 }, effect: { ap: -1, flag: 'c5_archive_entered' }, disabledReason: '行动力不足；可以喝咖啡再来。' },
  { icon: '📁', text: '资料间：接着翻翻', next: 'c5_s1_archive', cond: { flag: 'c5_archive_entered', notFlag: 'c5_schedule_seen', notFlag2: 'c5_safety_seen' } },
  { icon: '📁', text: '资料间：还有一份安全说明', next: 'c5_s1_archive', cond: { flag: 'c5_schedule_seen', notFlag: 'c5_safety_seen' } },
  { icon: '📁', text: '资料间：还有一份配送时间表', next: 'c5_s1_archive', cond: { flag: 'c5_safety_seen', notFlag: 'c5_schedule_seen' } },
  detour('休息室：这地方我来过？', 'c5_s1_ning_0', 'c5_s1_ning_done'),
  detour('宿舍走廊：又有人拖着箱子来回走', 'c5_s1_hall_0', 'c5_s1_hall_done'),
  { icon: '🖥️', text: '回控制台，看看明早那批药', next: 'c5_s1_order_0' },
], { bg: 'bg_pet_center' })
ask('c5_s1_archive', '资料室。一本配送时间表和一张放射性药物区域说明，各压着一枚回形针。', [
  { icon: '🗓️', text: '看配送时间表', next: 'c5_s1_schedule', cond: { notFlag: 'c5_schedule_seen' } },
  { icon: '🗺️', text: '看工作区域说明', next: 'c5_s1_safety', cond: { notFlag: 'c5_safety_seen' } },
  { icon: '↩️', text: '先回护士站', next: 'c5_s1_hub' },
], { bg: 'bg_pet_control' })
steps.c5_s1_schedule = scene('sys', '“预计到院”和“实测时间”是两栏。昨天那批，前后差了四十分钟。你记下了配送员的电话。', { bg: 'bg_pet_control', card: 'c5_timing', effect: { flag: 'c5_schedule_seen' }, next: 'c5_s1_archive' })
steps.c5_s1_safety = scene('sys', '照着图一比，刚才差点推开的那扇门，通往注射后的等候区。工作人员得从另一头进。', { bg: 'bg_pet_center', card: 'c5_radiation', effect: { flag: 'c5_safety_seen' }, next: 'c5_s1_archive' })
chain('c5_s1_ning', [
  ['ning', '你听，这微波炉，每转一圈就“嗒”一声。昨天还好好的。', { giftTo: 'ning' }],
  ['sys', '你取下玻璃盘。滚轮底下卡了半粒干米饭。'],
  ['ning', '哎，真不响了。那盒饺子是你的吧？我差点儿给你扔了，盒盖上只写了个“醋”。', { effect: { flag: 'c5_s1_ning_done' } }],
], 'c5_s1_hub', { bg: 'bg_breakroom' })
chain('c5_s1_hall', [
  ['sys', '趁药房回电话前，你回隔壁宿舍取充电线。走廊里又响起那阵拖箱子的声音。', { sprite: portraits.daughter }],
  ['daughter', '师傅，核医学中心怎么走？我妈下周来查脚，我替她先踩个点。说是过了蓝椅子就到了……'],
  ['me', '跟我走。我知道有个小门。您这箱子……'],
  ['daughter', '出差，刚下火车。您在这儿干好几年了吧？怎么连近道都知道？', { effect: { flag: 'c5_s1_hall_done' } }],
], 'c5_s1_hub', { bg: 'bg_pet_center' })
chain('c5_s1_order', [
  ['ning', '送药的车得改走下一趟。陈伯已经订好头班车了。我能让他晚点来，药还够不够得先问药房。'],
  ['me', '这两栏我差点抄串了。瓶签上写的是八点的**活度**，等车到了，还剩多少？'],
  ['gu', '拿这瓶**氟-18**试试。把钟往后拨一百一十分钟。', { card: 'c5_half_life' }],
], 'c5_s1_decay', { bg: 'bg_pet_control' })
steps.c5_s1_decay = scene('gu', '这瓶药晚到一会儿，会少多少？', { bg: 'bg_pet_control', tool: { kind: 'pet', task: 'decay', title: '这一份药，还剩多少？', prompt: '点 110 分钟，或拖动时间滑块看看活度变化。', help: '氟-18每过约110分钟，活度减半。220分钟后约剩四分之一。', next: 'c5_s1_decay_done' } })
steps.c5_s1_decay_done = scene('ning', '过了一个**半衰期**剩一半，再过一个就剩四分之一了。还好问了一句，药房说按新时间重新配。', { bg: 'bg_pet_control', effect: { skill: 1, flag: 'c5_decay_done' }, next: 'c5_s1_order_q' })
ask('c5_s1_order_q', '顾老师在纸上写了个“½”。“活度剩一半，机子上数到的也刚好少一半？”', [
  { icon: '💬', text: '「得看探头摆在哪儿，还得看数了多久。」', next: 'c5_s1_order_safe' },
  { icon: '💬', text: '「药的活度减半，机器数到的肯定也减半。」', next: 'c5_s1_order_help' },
], { bg: 'bg_pet_control', sprite: portraits.gu })
steps.c5_s1_order_safe = scene('gu', '嗯。拿同一瓶药，探测器往远处挪一点，接到的就少了。瓶子里**每秒有多少次衰变**，倒不归它管。', { bg: 'bg_pet_control', next: 'c5_s1_physics_0' })
steps.c5_s1_order_help = scene('gu', '那我头一回数十秒，第二回数二十秒呢？**活度**是每秒有多少次衰变。**计数**嘛，得看这段时间里机器接住了多少。', { bg: 'bg_pet_control', next: 'c5_s1_physics_0' })
chain('c5_s1_physics', [
  ['sys', '电话那边报来新一批药的时间。宁宁把名单上最后一个问号勾掉了。', { card: 'c5_emission' }],
  ['me', '顾老师，隔壁CT开机前我得看球管。咱们这台PET，射线打哪儿来？'],
  ['gu', 'PET 的信号从**身体里面**往外走，外面这一圈负责接。'],
  ['me', '那药换了，亮的地方也会换？'],
  ['gu', '嗯。就拿明天用的 **¹⁸F-FDG** 来说，它跟着**葡萄糖代谢**走。心肌有时候也亮得很。', { card: 'c5_sources' }],
  ['sys', '宁宁放下电话。“头班车那位跟我说，他特意买的早票，想过来吃碗面。”她赶紧又拨了回去。'],
], 'c5_s1_end', { bg: 'bg_pet_control' })
// R-17 只在第一、三、五班出现。旧存档可从中段接入，不假设玩家拔过线。
const leiMessage = { communication: 'sms', phone: portraits.lei, sprite: '' } as const
chain('c5_r17_note', [
  ['sys', '交班前，县院发来一封核查函。三年前，CT 室的远程质控盒传出去一批片子，编号 **R-17**。名单上有家你没听过的公司。'],
  ['lei', '睡没？院里找你写情况说明了吧。帮我提一句，后来断外网、保留回执，我也在场。', leiMessage],
  ['me', '这个我会写。对了，**拾帧影像**你熟吗？我明天问问他们技术负责人，片子怎么到他们那儿的。', leiMessage],
  ['lei', '……那串号是不是 0719 结尾的？', leiMessage],
  ['me', '对，你怎么知道？', leiMessage],
], 'c5_s1_end', { bg: 'bg_pet_control' })
finish('c5_s1_end', '交完班，手机上多了一条回复。“你打过来，响的也是我这部手机。第二张卡。”', 'c5_shift1_done')

// 第2班：一个老病人、一件技术问题；外渗来自已发生的质控记录，不新堆患者。
chain('c5_s2', [
  ['sys', '11月5日下午。一个大叔把片袋夹在膝盖中间，抽出一张单子，看一眼，又塞回去。宁宁给他拉了把椅子。', { sprite: portraits.qian, caseId: 'c5_qian' }],
  ['qian', '哎，搭把手，帮我撑一下袋口。好不容易翻出来，一松手又滑回去了。'],
  ['ning', '钱叔，先坐着找，您前面还有一位。今天那张是蓝边的。'],
  ['sys', '片袋里，去年的、前年的报告都叠得好好的。唯独今年这张CT，折痕正压着“术后新发”四个字。', { image: 'cg_c5_qian_bag', closeup: true }],
  ['qian', '头几年开完刀，年年都说挺好。今天来之前，我把地里的菜浇了两遍。'],
], 'c5_s2_qian_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_s2_qian_q', '钱叔手里的那张单子，又被折小了一圈。', [
  { icon: '📂', text: '把新旧片按日期分开', next: 'c5_s2_sort', effect: { flag: 'c5_qian_sorted' } },
  { icon: '💬', text: '「怎么浇了两遍？是怕今天回不去？」', next: 'c5_s2_worry' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.qian })
steps.c5_s2_sort = scene('qian', '就搁这儿，一年一袋。去年那只橡皮筋是我老伴扎的，松了也别扔啊。', { bg: 'bg_pet_center_day_v2', next: 'c5_s2_pre_0' })
steps.c5_s2_worry = scene('qian', '上回说来拍个片，一住就是半个月。今儿我跟老伴说，进城配副眼镜。', { bg: 'bg_pet_center_day_v2', next: 'c5_qian_promise_0' })
chain('c5_qian_promise', [
  ['qian', '我一见白大褂就忘词。待会儿你帮我问问，今天能回家吗？'],
  ['me', '行。我陪您听，头一件就问这个。', { sprite2: portraits.qian }],
], 'c5_s2_pre_0', { bg: 'bg_pet_center_day_v2' })
chain('c5_s2_pre', [
  ['gu', '钱叔，新旧片我都拿到了。今天还要看看，肺底新出来的那一小块，**摄取**怎么样。', { sprite2: portraits.qian }],
  ['sys', '注射完示踪剂，宁宁把老钱领进摄取室。他往里挪了挪，拍拍旁边的空位。', { bg: 'bg_pet_uptake_day_v2', sprite: portraits.qian }],
  ['qian', '你坐。我跟你说，这个季节种菜，最怕的就是——'],
  ['ning', '钱叔，先欠着这半句。您闭眼歇会儿，等做完了我来听。'],
  ['sys', '门轻轻合上了。回到控制台，顾老师把旁边那把椅子勾了过来。', { bg: 'bg_pet_control_day_v2' }],
], 'c5_s2_hub', { bg: 'bg_pet_center_day_v2' })
ask('c5_s2_hub', '林姐把记满字的单子折好，边走边跟女儿通着电话。离叫钱叔进机房还有一会儿。', [
  shopStop('挑点吃的带去休息室'),
  detour('控制台：核对外渗质控记录', 'c5_s2_leak_0', 'c5_leak_seen'),
  detour('休息室：帮顾老师找蓝盖饭盒', 'c5_s2_food_0', 'c5_s2_food_done'),
  detour('资料角：查老钱历年复查日期', 'c5_s2_index_0', 'c5_s2_index_done'),
  { icon: '✉️', text: '用市院明信片，给老周写两句', next: 'c5_s2_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { icon: '▶️', text: '回控制台，准备接钱叔', next: 'c5_s2_pair_intro_0' },
], { bg: 'bg_pet_control_day_v2' })
chain('c5_s2_leak', [
  ['ning', '你看这张，上回有人打完针，针眼边上鼓起来一小块。我把当时的情况记在下面了。'],
  ['me', '这儿留了一部分药，那拿注射量去算**SUV**，不就算偏了？'],
  ['gu', '有可能。宁宁，注射后量的数还在吗？', { card: 'c5_extravasation' }],
  ['sys', '宁宁从记录本的夹页抽出一张窄纸条。时间、读数，都在。你把它对到那一行。', { effect: { flag: 'c5_leak_seen', badge: 'c5_true_record' } }],
], 'c5_s2_hub', { bg: 'bg_pet_control_day_v2' })
chain('c5_s2_pair_intro', [
  ['sys', '屏幕上，两盏灯一前一后亮了。顾老师把回放停在这一帧。', { sprite: portraits.gu }],
  ['me', '这两头都接到了。那刚才那一下，是在正中间发生的？'],
  ['gu', '**正电子**跟电子**湮灭**，通常有两个约 **511 keV** 的光子往相反的方向飞。你把两头连起来，能指给我看是线上哪一点吗？', { card: 'c5_annihilation' }],
  ['ning', '你们慢慢猜。我去看看钱叔睡着没，他刚才还在拿手指头比画。'],
], 'c5_s2_coincidence', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_coincidence = scene('gu', '试试环上这两个探测器。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'coincidence', title: '这两盏灯，算一对吗？', prompt: '在环上各点一次 A、B，看看能不能连成一条线。', help: '同次湮灭、两颗光子都没转向时，这条线才对得上。把时间窗收窄，有些隔太久的信号就配不上了。', next: 'c5_s2_pair_done' } })
steps.c5_s2_pair_done = scene('gu', '就算配上了，光凭这一对也只画得出一条**响应线**。你想想，这条线一定画得准吗？', { bg: 'bg_pet_control_day_v2', card: 'c5_coincidence', effect: { skill: 1, flag: 'c5_pair_seen' }, next: 'c5_s2_acquire' })
chain('c5_s2_food', [
  ['gu', '你来的时候，冰箱上层有个蓝盖饭盒吗？我记得今天带了。', { giftTo: 'gu' }],
  ['ning', '您闺女刚给护士站打了个电话。她说，爸爸，今天的饭还在玄关。'],
  ['gu', '……怪不得早上拎着包，肩膀一点儿都不疼。', { effect: { flag: 'c5_s2_food_done' } }],
], 'c5_s2_hub', { bg: 'ch2_bg_breakroom_day' })
chain('c5_s2_index', [
  ['sys', '老钱最近三次复查，都是同一天。11月5日。'],
  ['me', '他连日子都没换过。'],
  ['sys', '第三个袋子里夹着一张旧车票。背面一行小字。“明年别买六点那班，没座。”', { effect: { flag: 'c5_s2_index_done' } }],
], 'c5_s2_hub', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_acquire = scene('sys', '老钱按呼叫走进检查室，在检查床上躺好。宁宁从窗口确认他的位置，采集床缓缓进入探测器环。', { bg: 'bg_pet_control_day_v2', scan: { kind: 'pet', label: '老钱｜本次PET/CT采集', durationMs: 3000 }, next: 'c5_s2_scan_0' })
chain('c5_s2_scan', [
  ['sys', '老钱刚坐起身，先往床底下找鞋。宁宁送他出去，顾老师把鼠标推过来。', { sprite: portraits.gu }],
  ['me', '这儿有个小亮点。光看PET，我拿不准是在肺底，还是挨着肝顶。', { image: 'pet_fusion', imageLabel: '老钱｜本次 PET' }],
  ['gu', '那把**同一层CT**调出来。两次采集赶上他吸气、呼气，膈肌的位置可能差一截。', { image: 'pet_fusion_ct', imageLabel: '老钱｜同次 CT' }],
], 'c5_s2_fusion', { bg: 'bg_pet_control_day_v2' })
steps.c5_s2_fusion = scene('gu', '盯着胸腹交界，把叠层挪一点。', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'fusion', title: '亮点挨着哪儿？', prompt: '拖动图像试试错位，或分别看看 PET 和 CT。', image: 'pet_fusion', reference: 'pet_fusion_ct', images: { 融合: 'pet_lung' }, help: '拿CT的轮廓当参照。叠层一错位，同一处摄取就可能被看成落在另一边。', next: 'c5_s2_fusion_done' } })
steps.c5_s2_fusion_done = scene('gu', '再看钱叔这张原图。亮点挨着膈面，我还要翻几层，看看它跟哪边连着。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', card: 'c5_fusion', effect: { skill: 1, flag: 'c5_fusion_done' }, next: 'c5_s2_image_q' })
ask('c5_s2_image_q', '顾老师停在那一层。“你先看见什么？”', [
  { icon: '🗂️', text: '「肺底这点亮。去年的片子上有吗？」', next: 'c5_s2_context' },
  { icon: '💬', text: '「可心脏那一大片，比它还亮。」', next: 'c5_s2_bright' },
], { bg: 'bg_pet_control_day_v2', image: 'pet_lung', imageLabel: '老钱｜本次PET/CT同次对照', sprite: portraits.gu })
steps.c5_s2_context = scene('gu', '去年这儿还没有。这次的CT上多了一小块，正好跟它挨着。你把片袋拿来，咱们跟钱叔说说。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', next: 'c5_s2_result_0' })
steps.c5_s2_bright = scene('gu', '心肌也用葡萄糖，当然能亮。炎症也会。钱叔这块要接着查，是因为跟去年的CT比，多出来了一块。', { bg: 'bg_pet_control_day_v2', image: 'pet_lung', next: 'c5_s2_result_0' })
chain('c5_s2_result', [
  ['gu', '钱叔，跟去年的片子比，肺底确实多了一小处。光看这张片子，还说不准是什么。', { sprite2: portraits.qian, card: 'c5_uptake', next: 'c5_qian_home' }],
  ['qian', '那我回去找谁？上回跑了三栋楼，回家一掏兜，三张挂号单。'],
  ['ning', '我给您写在这张纸上。您要是再翻不着，就给我们打电话。', { sprite2: portraits.qian }],
  ['qian', '这张要也翻不着，上哪儿找你们电话去？', { next: 'c5_s2_contact' }],
  ['sys', '老钱把片袋合上，闭着眼睛一摸，果然摸到了那个折角。他从袋底摸出两包菜种塞给你。', { image: 'cg_c5_qian_seeds', imageLabel: '老钱留下的两包菜种', closeup: true, effect: { item: 'c5_qian_seeds', flag: 'c5_qian_gift', badge: 'c5_followup' } }],
  ['qian', '刚才那半句，种菜最怕的是手勤。一天浇两遍，根都泡坏了。两包，你留一包，另一包给科里。'],
], 'c5_qian_pickup_0', { bg: 'bg_pet_center_day_v2' })
steps.c5_qian_home = scene('qian', '您等会儿。我听到“多了一处”，后头就没听进去了。……今天我还能回家吗？', { bg: 'bg_pet_center_day_v2', next: 'c5_qian_answer' })
steps.c5_qian_answer = scene('gu', '能，今天就能回家。下趟先去县里看门诊，我刚跟那边的医生通过电话。', { bg: 'bg_pet_center_day_v2', sprite2: portraits.qian, next: 'c5_s2_result_1' })
chain('c5_qian_pickup', [
  ['qian', '我儿子开车来接。小孙女非要跟来，三岁半了，见我还得坐我腿上。'],
  ['ning', '今天就让您儿子一个人来吧。**显像剂**还在体内，这次 PET 做完**六小时内**，跟**小孩、孕妇**保持点距离，先别抱孙女。', { sprite2: portraits.qian }],
  ['qian', '她可在家等我讲故事呢。昨晚讲到一半，我先睡着了。'],
  ['me', '您儿子到侧门再给您打电话吧。今天尽量**别在人多的地方逗留**。这儿有座，您正好跟小孙女通个视频。'],
  ['sys', '你把椅子挪到信号好的窗边。老钱戴上眼镜，对着屏幕小声问：“昨晚讲到哪儿了？……狼还没敲门啊？”', { sprite: portraits.qian }],
], 'c5_s2_evening_0', { bg: 'bg_pet_center_day_v2' })
ask('c5_s2_contact', '宁宁愣了愣，把笔递给你。转诊医生的号码就写在最上头。', [
  { icon: '📎', text: '折个耳朵，夹在片袋最外边', next: 'c5_s2_result_4', effect: { heart: 1, flag: 'c5_contact_tab' } },
  { icon: '📱', text: '帮他存成“复查电话”，试着搜一遍', next: 'c5_s2_result_4', effect: { heart: 1, flag: 'c5_contact_phone' } },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.qian })
chain('c5_s2_evening', [
  ['sys', '侧门的灯亮了，老钱儿子的车也到了。老钱坐进车里，故事还没讲完。宁宁站在窗边，目送那辆车拐过路口。', { sprite: portraits.ning }],
  ['ning', '他说浇两遍根就坏了。那他今早怎么还浇了两遍？'],
  ['me', '……他出门的时候，大概也不知道今天回不回得去。'],
], 'c5_s2_end', { bg: 'bg_pet_center' })
finish('c5_s2_end', '收班。你把两包菜种并排放进抽屉，给县里那包折了个角。', 'c5_shift2_done')

// 第3班：方向选择→闪烁与定位→多角度发射投影→同源重建。
chain('c5_s3', [
  ['sys', '11月8日下午。**SPECT/CT** 室刚做完质控。顾老师把模体的照片扣在桌上，只留下一张正面投影。', { image: 'cg_c5_spect_room', closeup: true, imageLabel: '单光子室的双探头 SPECT/CT' }],
  ['gu', '前后两个探头，像不像两块大夹板？刚才它俩围着模体转了一圈。给你看其中一个方向，你猜里面有几个？', { nuclearFigure: 'front' }],
  ['ning', '上回他也拿这张考我。你猜完，我再告诉你我怎么答的。', { nuclearFigure: 'front' }],
  ['me', '能先让我看看侧面吗？'],
  ['sys', '顾老师笑了，把操作位让出来。“行。先拿这份侧面的数据试试，给你换一块准直器。”'],
], 'c5_s3_hub', { bg: 'cg_c5_spect_room' })
const generatorLabels = detour('资料角：看看“母核”和“子核”那两张标签', 'c5_s3_number_0', 'c5_number_seen')
ask('c5_s3_hub', '等工作站把质控记录调出来，先去哪儿？', [
  shopStop('去买杯喝的'),
  generatorLabels,
  detour('休息室：套套宁宁的话', 'c5_s3_ning_0', 'c5_s3_ning_done'),
  { icon: '🖥️', text: '回工作站，试试准直器', next: 'c5_s3_collimator' },
], { bg: 'cg_c5_spect_room' })
chain('c5_s3_number', [
  ['sys', '台账上，同一台发生器，昨天取过一次，今天居然又能取。'],
  ['me', '昨天都取出来了，今天这点是哪儿来的？'],
  ['gu', '这里面，**母核钼-99** 还在。过一阵，它又衰变出一批**子核锝-99m**。', { card: 'c5_sources', effect: { flag: 'c5_number_seen' } }],
], 'c5_s3_hub', { bg: 'cg_c5_spect_room' })
chain('c5_s3_ning', [
  ['ning', '顾老师也考过我。我那会儿还没张嘴，他就笑了。', { giftTo: 'ning' }],
  ['me', '所以你到底猜的几个？'],
  ['ning', '我说他那屏幕该擦了。你回去看，那儿真有个指印。', { effect: { flag: 'c5_s3_ning_done' } }],
], 'c5_s3_hub', { bg: 'ch2_bg_breakroom_day' })
steps.c5_s3_collimator = scene('gu', '拉长这些孔，看看哪些光子会被挡住。', { bg: 'cg_c5_spect_room', tool: { kind: 'pet', task: 'collimator', title: '留下哪条路？', prompt: '把孔拉长到约 20 mm，看看两个峰怎么变。', help: '孔宽相同时，孔越长，斜着来的光子越难通过。留下来的计数少了，但方向更清楚。', next: 'c5_s3_detector_0' } })
chain('c5_s3_detector', [
  ['me', '孔拉长以后，斜着来的少了。**分辨率**上去了，**灵敏度**就下来了。', { card: 'c5_collimator' }],
  ['gu', '再往后看。光子打进**闪烁晶体**，亮一下。**光电倍增管**把这点光变成电脉冲，再放大。', { card: 'c5_gamma_chain' }],
  ['me', '所以这几个管子，离得近的收光多，离得远的少？'],
  ['gu', '对，拿它们的信号一比，就能给刚才那一闪**定位**。', { effect: { flag: 'c5_gamma_chain_seen' } }],
], 'c5_s3_spect_intro_0', { bg: 'cg_c5_spect_room' })
chain('c5_s3_spect_intro', [
  ['me', '从侧面看，有两个峰。可正面怎么就剩一团了？', { nuclearFigure: 'side' }],
  ['gu', '也许只是一个形状不规则的呢？试试把几个方向的投影合起来。'],
  ['sys', '顾老师调回最早那张正面投影。你把手搭上鼠标。', { nuclearFigure: 'front' }],
], 'c5_s3_spect', { bg: 'cg_c5_spect_room' })
steps.c5_s3_spect = scene('gu', '你想转到哪一面看？', { bg: 'cg_c5_spect_room', tool: { kind: 'pet', task: 'spect', title: '这一团能分开吗？', prompt: '换成 16 个方向或 64 个方向，找出重叠的亮点。', help: '各角度量到的投影排成正弦图，再用滤波反投影重建同一模体。', next: 'c5_s3_spect_done' } })
steps.c5_s3_spect_done = scene('me', '真有两处！从正面看，前后两处正好叠在一起。', { bg: 'cg_c5_spect_room', card: 'c5_spect', effect: { skill: 1, flag: 'c5_spect_seen' }, next: 'c5_s3_late_0' })
chain('c5_s3_late', [
  ['ning', '你答完啦？我当年说的是“先把屏幕擦擦”。后来他桌上就多了这块布。'],
  ['sys', '候诊区渐渐空了。吃完晚饭，县院核查组发来了**拾帧影像**的训练清单。第一批，**R-17**。后面还附着一张肺结节筛查软件的报价单，抬头竟是你们县院。', { bg: 'bg_pet_control' }],
], 'c5_r17_call_0', { bg: 'cg_c5_spect_room' })
const hanCall = { communication: 'call', phone: portraits.han, sprite: '' } as const
const leiCall = { communication: 'call', phone: portraits.lei, sprite: '' } as const
const r17Room = { bg: 'bg_pet_control' }
chain('c5_r17_call', [
  ['sys', '你拨通厂家韩经理的电话。刚报完名字，他就说：“正好，小雷也在线。咱们仨一块儿说。”', hanCall],
  ['me', '韩经理，县院当年只同意拿这批片子做**远程质控**。现在倒好，拿我们的片子练了个软件，再卖回给我们？', hanCall],
  ['han', '拾帧是我跟小雷合开的。厂里那批数据转给拾帧，交付单上签的是我。可谁半夜两点给我打电话，说手头有现成的片子？', hanCall],
  ['lei', '是我。半夜就一个人看片，能有个软件帮着多看一眼，我就觉得值。老韩，你当初怎么答应我的？', leiCall],
  ['han', '头一年免费。我说的清清楚楚。', hanCall],
  ['lei', '你说的是“你们医院用，永远不收钱”。亏我还挨个科室给你数电脑！', leiCall],
  ['han', '那你收第一笔分红的时候，怎么没说要把钱退给医院？', hanCall],
], 'c5_r17_q', r17Room)
ask('c5_r17_q', '两边都没再出声。听筒里，韩经理把笔盖按得咔哒响。', [
  { icon: '📞', text: '「小雷，那晚你为什么还帮我留回执？」', next: 'c5_r17_trust_0' },
  { icon: '📄', text: '「韩经理，第一笔分红？已经卖给谁了？」', next: 'c5_r17_sales_0' },
], { ...r17Room, ...hanCall })
chain('c5_r17_trust', [
  ['lei', '韩经理说，等盒子一收走，出了事，医院里查得到的就剩我的工号。你说我怕不怕？', leiCall],
  ['me', '我还想呢，幸亏有你在，早晚能查出这些片子到了谁手里。', leiCall],
  ['lei', '我在你聊天框里打了好几遍“是我”。删了又打。最后只敢问你，第二天还上不上夜班。', leiCall],
], 'c5_r17_hangup', r17Room)
chain('c5_r17_sales', [
  ['han', '一家体检中心。还有两家在试用，没付钱。', hanCall],
  ['me', '交给县院的名单上怎么就一家？', hanCall],
  ['han', '你们要的是客户名单。……行，那两家我也补。试用的机器还没撤。', hanCall],
], 'c5_r17_hangup', r17Room)
steps.c5_r17_hangup = scene('sys', '通话结束。你把刚才听到的话记进情况说明，也写下小雷当年帮忙留回执的事。邮件下方还有两份同名附件。', { ...r17Room, next: 'c5_s3_after_hub' })
ask('c5_s3_after_hub', '收班前还有一小段空档。', [
  shopStop('下班前再逛逛'),
  detour('控制台：对照两份附件，追查当年的匿名短信', 'c5_s3_meeting_0', 'c5_sms_resolved'),
  { icon: '✉️', text: '用市院明信片，给老周写两句', next: 'c5_s3_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { icon: '🌙', text: '收好教具，下班', next: 'c5_s3_end' },
], { bg: 'bg_pet_control' })
// 通话没有核查奖励。亲手对照原件后才获得原有收藏和勋章。
steps.c5_s3_meeting_0 = scene('sys', '两份文件并排打开。县院这一份写着“远程质控”，厂家那份多了一行“商业算法训练”。小雷单独打来视频。', { ...r17Room, ...leiCall, next: 'c5_s3_records_4' })
steps.c5_s3_records_4 = scene('sys', '你翻到厂方存的**首版提案**。小雷发出它的时候，盒子还没装。提案、导出清单和已付款的结算单上，批号都是 R-17。', { bg: 'bg_pet_control', image: 'cg_c5_record_confrontation_v2', closeup: true, card: 'c5_data_source', effect: { flag: 'c5_lei_origin_verified', badge: 'c5_source' }, next: 'c5_s3_reveal_4' })
steps.c5_s3_reveal_4 = scene('me', '改用途、签交付的是韩经理。可挑哪些人的片子，你在装机前就列好了？', { ...r17Room, ...leiCall, effect: { flag: 'c5_han_identified' }, next: 'c5_s3_reveal_5' })
steps.c5_s3_reveal_5 = scene('lei', '嗯。我专挑有好几年复查片的。片子谁导的、钱进了谁的卡，我都写了。明早我自己去交。', { ...r17Room, ...leiCall, effect: { flag: 'c5_lei_accounted' }, next: 'c5_s3_sms_0' })
steps.c5_s3_sms_0 = scene('sys', '挂断后，你照着附件里发过匿名短信的旧工作号，拨给了雯雯。', { bg: 'bg_pet_control', communication: 'call', phone: portraits.wen, next: 'c5_s3_sms_1' })
steps.c5_s3_sms_1 = scene('wen', '喂，听得见吗？短信是我发的。同一批片子，合同换了一页，用途就变了。盒子要是也收走，连回执都没得对了。', { bg: 'bg_pet_control', communication: 'call', phone: portraits.wen, sprite: '', voice: 'vox_trilogy_wen_v2', next: 'c5_s3_sms_4' })
steps.c5_s3_sms_4 = scene('sys', '雯雯交了两版附件和旧工作号的发送记录。两条短信的时间都对上了。县院留下的回执也证实，**断网后再没传出过新片**。', { bg: 'bg_pet_control', card: 'c5_offline', effect: { flag: 'c5_sms_resolved', badge: 'c5_old_message' }, next: 'c5_s3_sms_5' })
steps.c5_s3_sms_5 = scene('gu', '你要再坐会儿吗？行，我给你留盏灯。', { bg: 'bg_pet_control', effect: { flag: 'c5_source_checked' }, next: 'c5_s3_after_hub' })
finish('c5_s3_end', '交接完，顾老师替你按住了电梯。一路下到一楼，他没问你刚才在跟谁说话。', 'c5_shift3_done', 'bg_pet_center')
// 已有中途档的旧资料节点只接入短收尾，不补造“已看完”旗标。
for (const id of ["c5_s3_lei_0","c5_s3_lei_1","c5_s3_lei_2","c5_s3_han_0","c5_s3_han_1","c5_s3_han_2","c5_s3_meeting_1","c5_s3_meeting_2","c5_s3_meeting_3","c5_s3_records_0","c5_s3_records_1","c5_s3_records_2","c5_s3_records_3","c5_s3_evidence_q","c5_s3_evidence","c5_s3_evidence_help","c5_s3_reveal_0","c5_s3_reveal_1","c5_s3_reveal_2","c5_s3_reveal_3","c5_s3_reveal_6","c5_s3_lei_q","c5_s3_lei_account","c5_s3_lei_both","c5_s3_sms_2","c5_s3_sms_3","c5_s3_sms_reason_0","c5_s3_sms_reason_1","c5_s3_sms_reason_2","c5_s3_sms_reason_3"]) {
  steps[id] = scene('sys', '县院的回信到了，附件里有两份一模一样的文件名。', { bg: 'bg_breakroom', next: 'c5_s3_meeting_0' })
}

// 第4班：先就诊，再查询旧记录；延迟显像属于同日医师安排。
chain('c5_s4', [
  ['sys', '11月11日，下午两点四十。手机响了。对方先报了自己的名字，又跟旁边的人道了声谢。', { bg: 'bg_pet_control_day_v2', communication: 'call', phone: portraits.xu }],
  ['xu', '我是许建平。到了，早了一班车。现在我左边是核磁，右边是停车场，县里说的核医学在哪儿啊？', { communication: 'call', phone: portraits.xu, sprite: '', next: 'c5_xu_again' }],
  ['me', '您别动，我知道您站哪儿了。回头看那排蓝椅子，我马上来。', { communication: 'call', phone: portraits.xu, sprite: '' }],
  ['sys', '你从小门探出头。许建平就在两栋楼中间，举着手机，背对着你。', { bg: 'bg_pet_center_day_v2', sprite: portraits.xu, caseId: 'c5_xu' }],
  ['xu', '我刚才还跟司机说，这地方我熟。还好他没下车看。'],
  ['me', '您是特意坐早一班车的？'],
  ['xu', '以前开长途，我能把发车时间背到分。轮到自己坐车，就怕赶不上。'],
], 'c5_s4_hub', { bg: 'bg_pet_center_day_v2' })
steps.c5_xu_again = scene('sys', '你心里直嘀咕。怎么又是许师傅？我都跑到市院来进修了，居然还能跟他排上同一个班。', { bg: 'bg_pet_control_day_v2', communication: 'call', phone: portraits.xu, next: 'c5_s4_2' })
const routeMap = detour('休息室：宁宁拿来一张手绘路线', 'c5_s4_map_0', 'c5_s4_map_done')
const autoContour = detour('控制台：看看电脑自动圈的范围', 'c5_s4_ai_0', 'c5_ai_seen')
ask('c5_s4_hub', '许师傅到了候诊区。前面还有一位，宁宁替你留了把椅子。', [
  shopStop('逛逛文具架'),
  routeMap, autoContour,
  { icon: '🚪', text: '回候诊区，继续本次检查', next: 'c5_s4_clinical_0' },
], { bg: 'bg_pet_center_day_v2' })
chain('c5_s4_father', [
  ['xu', '我爸叫许守义，九八年从县里转出去的。后来联系上他一个老工友的家里人。前阵子，人家寄了封信到县院。'],
  ['sys', '他从夹层抽出一张取件通知。县院档案室有材料等他领，收件人一栏写着许建平。'],
  ['xu', '我查了这么多年。真让我去拿，光是这张单子，我就揣了小半个月。'],
  ['sys', '你帮他看清取件地址，他把通知折回原样。“周一我去。周三来的时候，你还在吧？”', { effect: { flag: 'c5_father_applied' } }],
], 'c5_s4_archive_after', { bg: 'bg_pet_center' })
steps.c5_s4_archive_after = scene('sys', '“在。您要是愿意，带来我陪您看。”许建平扣上口袋，按亮了下行键。', { bg: 'bg_pet_center', next: 'c5_s4_end' })
chain('c5_s4_map', [
  ['ning', '钱叔上回绕了三栋楼，今天又来一个。给，你照我这张图走一遍。', { giftTo: 'ning' }],
  ['me', '你站里面画的吧？从外面进，蓝椅子在左手边。'],
  ['ning', '……还真是。你等等，我重画一张给许叔。', { effect: { flag: 'c5_s4_map_done' } }],
], 'c5_s4_hub', { bg: 'ch2_bg_breakroom_day' })
chain('c5_s4_ai', [
  ['sys', '等顾老师调出前几天的片子，你发现电脑已经勾好了一圈。'],
  ['me', '刚画完就有数了？等一下，这一小条也算进去了？'],
  ['gu', '眼尖。这一条是旁边的肌肉。你看，我把边界往回拉，数就变了。', { card: 'c5_ai', effect: { flag: 'c5_ai_seen' } }],
], 'c5_s4_hub', { bg: 'bg_pet_control_day_v2' })
chain('c5_s4_clinical', [
  ['gu', '许师傅，县里这几次复查的片子我看过了。**左边脖子深处**还有几处没消，今天咱们重点看这儿。'],
  ['xu', '那腰的这袋还要吗？我怕少拿一张，又得跑回去。'],
  ['gu', '先收起来。今儿要用的都齐了。'],
  ['sys', '宁宁给他打完针，留他安静躺一会儿。许建平关了手机的声音，来时的车票还攥在手里。', { bg: 'bg_pet_uptake_day_v2', next: 'c5_s4_acquire' }],
  ['me', '这点看着挺亮。您刚量的**SUV**倒没我想的那么高。', { image: 'pet_neck', bg: 'bg_pet_control_day_v2', imageLabel: '许建平｜本次颈部PET/CT对照' }],
  ['gu', '还得翻翻注射记录。**注射后隔了多久**才扫的？时间不同，量出来的数也会变。', { image: 'pet_neck', card: 'c5_suv' }],
], 'c5_s4_gray_q', { bg: 'bg_pet_center_day_v2' })
steps.c5_s4_acquire = scene('sys', '时间到了。许建平躺上检查床，朝窗外的你抬了抬手。', { bg: 'bg_pet_control_day_v2', scan: { kind: 'pet', label: '许建平｜本次PET/CT采集', durationMs: 3000 }, next: 'c5_s4_attenuation_0' })
chain('c5_s4_attenuation', [
  ['sys', '采集结束。顾老师把颈部这一层放大，笔尖停在屏幕右边。', { image: 'pet_neck', imageLabel: '许建平｜本次颈部PET/CT对照', next: 'c5_s4_read_q' }],
  ['gu', '对，屏幕右边是他的**左颈**。顺着 CT 往下翻，还能看出它跟旁边的血管挨得有多近。', { image: 'pet_neck', next: 'c5_s4_read_ac' }],
  ['gu', '记得钱叔膈肌那儿吗？两张图对不齐，位置会看岔，拿CT做**衰减校正**也会跟着偏。', { image: 'pet_neck', card: 'c5_attenuation' }],
], 'c5_s4_clinical_4', { bg: 'bg_pet_control_day_v2' })
ask('c5_s4_read_q', '顾老师点了点这几个亮点。“要在许师傅脖子上比给他看，你指哪边？”', [
  { icon: '🔍', text: '指许师傅的右颈', next: 'c5_xu_reverse' },
  { icon: '🔍', text: '指许师傅的左颈', next: 'c5_xu_left' },
], { bg: 'bg_pet_control_day_v2', image: 'pet_neck', sprite: portraits.gu })
steps.c5_xu_left = scene('me', '跟县里那张申请单对上了。', { bg: 'bg_pet_control_day_v2', image: 'pet_neck', effect: { skill: 1 }, next: 'c5_s4_attenuation_1' })
steps.c5_xu_reverse = scene('gu', '把自己挪到床尾，朝他头顶看。你右手边，是许师傅的**左颈**。', { bg: 'bg_pet_control_day_v2', image: 'pet_neck', next: 'c5_s4_read_ac' })
steps.c5_xu_guide = scene('gu', '这张横断面从脚端看，图右对应**左颈**。CT 能帮忙认位置，还能帮 PET 补一笔账。', { bg: 'bg_pet_control_day_v2', image: 'pet_neck', next: 'c5_s4_read_ac' })
steps.c5_s4_read_ac = scene('gu', '再看深处这个点。光子穿过这么厚一层组织，有些就到不了探头了。少收了多少，咱们也靠 **CT** 来估。', { bg: 'bg_pet_control_day_v2', image: 'pet_neck', next: 'c5_s4_attenuation_2' })
ask('c5_s4_gray_q', '你回到候诊区。许建平站在门口，手机一直攥在手里。“那……我现在能买回去的票了？”', [
  { icon: '🪑', text: '「先别买。得留点时间，可能还要再拍一回。」', next: 'c5_s4_gray_honest' },
  { icon: '💬', text: '「您一直在看表，是怕赶不上车？」', next: 'c5_s4_gray_listen' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.xu })
steps.c5_s4_gray_honest = scene('xu', '哎，好。刚才在外头，我都把回程票翻出来了。', { bg: 'bg_pet_center_day_v2', next: 'c5_s4_delay_0' })
steps.c5_s4_gray_listen = scene('xu', '车倒好办。我就怕他说“再看看”。上回这么一说，我在家等了三个月。', { bg: 'bg_pet_center_day_v2', next: 'c5_s4_delay_0' })
chain('c5_s4_delay', [
  ['gu', '先别急着走。傍晚咱们再看一遍脖子，不用重新打针。赶得上回去的车吗？'],
  ['sys', '许建平算了算，点点头。等他做完延迟显像，窗外的路灯已经亮了。', { bg: 'bg_pet_center', sprite: portraits.ning, sprite2: portraits.xu }],
  ['gu', '两次看着差别不大。许师傅，我想请门诊医生再摸一摸，跟您商量要不要取点组织看看。', { card: 'c5_delayed' }],
  ['xu', '那能把下一趟定下来吗？我坐哪班车，今天回去就好买票。'],
  ['gu', '下周三，**十五号上午九点**。我跟门诊确认过了。'],
  ['sys', '宁宁递来复诊单。许建平一手托着手机，食指在键盘上慢慢戳。', { sprite: portraits.xu }],
], 'c5_s4_record_guard', { bg: 'bg_pet_center_day_v2' })
steps.c5_s4_record_guard = scene('sys', '“11月15日，上午9点。”他又加了个提前一天的提醒。宁宁瞥了一眼，替他把字号调大了一档。', { bg: 'bg_pet_center', next: 'c5_s4_wait_0' })
chain('c5_s4_wait', [
  ['xu', '你们这儿九点，六点四十那班就够了。'],
  ['me', '那就六点四十？'],
  ['xu', '……我还是买六点二十的吧。'],
  ['sys', '电梯到了。许建平把票订好，朝你晃了晃手机。', { sprite: portraits.xu, effect: { flag: 'c5_xu_exam_done', badge: 'c5_two_pockets' } }],
], 'c5_s4_archive_q', { bg: 'bg_pet_center' })
ask('c5_s4_archive_q', '电梯门开了，许建平却没进去。他从片袋里摸出半张折得发白的纸。“你还有两分钟吗？”', [
  { icon: '📁', text: '替他看看那张取件通知', next: 'c5_s4_father_0', cond: { notFlag: 'c5_father_applied' } },
  { icon: '🚪', text: '替他按住电梯，约好周三见', next: 'c5_s4_end' },
], { bg: 'bg_pet_center', sprite: portraits.xu })
finish('c5_s4_end', '电梯一层一层往下走。你翻开排班表。十五号，正好是你在市院的最后一个早上。', 'c5_shift4_done', 'bg_pet_center')

// 第5班：同源计数涨落与重建；把观察留给接班的新同事。
chain('c5_s5', [
  ['sys', '11月14日下午。你刚走到控制台，顾老师就叫住你。“来，你上回数出来的东西，今天多了一个。”'],
  ['gu', '还是那个模体。看右边，淡淡的那一小撮。上回有吗？', { nuclearFigure: 'few' }],
  ['me', '等会儿。您是不是趁我不在，往里添东西了？'],
  ['ning', '他今天连模体柜的钥匙都没找着。'],
  ['sys', '顾老师把两段采集的起止时间调出来。两段一样长，收到的计数却差了一截。'],
], 'c5_s5_hub', { bg: 'bg_pet_control_day_v2' })
ask('c5_s5_hub', '工作站正在调前几天的记录。趁这会儿，去哪儿走走？', [
  shopStop('看看能带什么回县里'),
  detour('休息室：和顾老师整理转诊联系人', 'c5_s5_contacts_0', 'c5_contacts_done'),
  detour('走廊：哪儿响了两声？', 'c5_s5_buzzer_0', 'c5_buzzer_done'),
  { icon: '✉️', text: '用市院明信片，给老周写两句', next: 'c5_s5_postcard_0', cond: { item: 'c5_postcard', notFlag: 'c5_postcard_used' }, effect: { loseItem: 'c5_postcard', flag: 'c5_postcard_used' } },
  { icon: '🪴', text: '拿育苗小盆，向老钱问问这两包菜种', next: 'c5_seed_pot_0', cond: { item: 'c5_seed_pot', flag: 'c5_qian_gift', notFlag: 'c5_seed_pot_used' }, effect: { loseItem: 'c5_seed_pot', flag: 'c5_seed_pot_used' } },
  { icon: '🖥️', text: '回工作站，累计同一模体的计数', next: 'c5_s5_noise_0' },
], { bg: 'bg_pet_center_day_v2' })
chain('c5_s5_contacts', [
  ['gu', '县里联系人这一栏，你怎么留的自己手机号？', { giftTo: 'gu' }],
  ['me', '平时都是我接。……坏了，我要是刚下夜班睡得死呢？再添上值班室的分机吧。'],
  ['gu', '行。我这边也给你个直拨号。上次你在总机那儿转了几回？', { card: 'c5_referral', effect: { flag: 'c5_contacts_done', badge: 'c5_connection' } }],
], 'c5_s5_hub', { bg: 'ch2_bg_breakroom_day' })
chain('c5_s5_buzzer', [
  ['sys', '滴，滴。你和宁宁同时站了起来。摄取室的门开着，里面一个人也没有。'],
  ['ning', '嘘。你站这儿听，再往前走一步。'],
  ['sys', '又是两声。这回听清了，声音从宁宁口袋里传出来。她掏出交班用的定时器，盯着它看了两秒。', { effect: { flag: 'c5_buzzer_done', badge: 'c5_sound_source' } }],
], 'c5_s5_hub', { bg: 'bg_pet_center_day_v2' })
chain('c5_s5_qian', [
  ['sys', '走廊里的拍球声刚听不见，护士站的电话响了。宁宁朝你招手。“钱叔，非要跟你本人说。”', { communication: 'call', phone: portraits.qian }],
  ['qian', '跟医生约上了！下周去门诊。回去我跟老伴坦白了，她头一句就问我，眼镜呢？', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['me', '您怎么说的？', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['qian', '我说，还是你看得清。她倒好，给我拿了袋菜籽，让我挑瘪的。对了，咱俩比比谁家先出苗？', { communication: 'call', phone: portraits.qian, sprite: '', effect: { flag: 'c5_qian_followed' } }],
], 'c5_s5_dusk_0', { bg: 'bg_pet_control_day_v2' })
chain('c5_s5_noise', [
  ['me', '您别在我旁边笑，我越看越觉得真有第三个。', { nuclearFigure: 'few' }],
  ['gu', '把后面那段也加进来。别眨眼，看它还在不在原来那儿。'],
], 'c5_s5_counting', { bg: 'bg_pet_control_day_v2' })
steps.c5_s5_counting = scene('gu', '这小亮点，下一段还有吗？', { bg: 'bg_pet_control_day_v2', tool: { kind: 'pet', task: 'counting', title: '真有第三个吗？', prompt: '再收几段计数，也可以一次连收到第 20 段。', help: '每段都有泊松计数涨落。有效事件积得越多，相对涨落通常越小，两处目标更容易辨认。', next: 'c5_s5_counting_done' } })
steps.c5_s5_counting_done = scene('me', '中间那两处还在，右边这一小撮淡下去了。原来是**计数涨落**，差点儿就上您的当了。', { bg: 'bg_pet_control_day_v2', card: 'c5_counting', effect: { skill: 1, flag: 'c5_counting_seen' }, next: 'c5_s5_qian_0' })
chain('c5_s5_dusk', [
  ['sys', '窗外天色暗下来，县里发来下周排班表。你名字后面多了一行小字。“带新同事，第一夜。”'],
  ['gu', '哎哟，要带人了。刚才那两份演示挑一个，给你拷走。'],
], 'c5_s5_report_q', { bg: 'bg_pet_control' })
// 商品只在持有且尚未用过时出现；消费、旗标与游标由共享运行时一起保存。
function postcard(prefix: string, next: string, bg = 'ch2_bg_breakroom_day') {
  chain(prefix, [
    ['sys', '你在收件栏写下“田头技术大学，周老师收”。笔尖一顿，想起他临走前特意交代的事。', { image: 'item_c5_postcard_v2' }],
    ['me', '“周老师，二楼牛肉面八块，添面免费。等您下次来，我请。”'],
    ['sys', '你把卡片和食堂菜单拍给老周，再把卡片塞进代寄袋。手机上立刻多了条消息。', { communication: 'sms', phone: portraits.zhou }],
    ['zhou', '字写太满了，邮票贴哪儿？菜单那张重发，看不清汤多少钱。', { communication: 'sms', phone: portraits.zhou, sprite: '', effect: { badge: 'c5_postcard_reply' } }],
  ], next, { bg })
}
postcard('c5_s2_postcard', 'c5_s2_hub')
postcard('c5_s3_postcard', 'c5_s3_after_hub', 'bg_breakroom')
postcard('c5_s5_postcard', 'c5_s5_hub')
chain('c5_seed_pot', [
  ['sys', '你把小陶盆和底下那只碟子分开摆好，拍了张照发给老钱。他干脆打了过来。'],
  ['qian', '盆挺好。底下那个孔，你拿什么堵的？', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['me', '垫了个塑料袋。怕一浇水，底下那摞交班本就遭殃了。', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['qian', '快抽了，让水淌出来。旁边那只碟子，难道是送你装醋的？', { communication: 'call', phone: portraits.qian, sprite: '' }],
  ['sys', '你把碟子往盆底下一扣。严丝合缝。', { effect: { flag: 'c5_seed_pot_ready', badge: 'c5_window_seed' } }],
], 'c5_s5_hub', { bg: 'ch2_bg_breakroom_day' })
ask('c5_s5_report_q', '顾老师问：“回去带新人，你准备先让他看什么？”', [
  { icon: '📊', text: '带上计数演示，让他加一段试试', next: 'c5_s5_report_ok', effect: { flag: 'c5_teach_counts' } },
  { icon: '🔄', text: '带上转方向的演示，让他找那两个目标', next: 'c5_s5_report_help', effect: { flag: 'c5_teach_angles' } },
], { bg: 'bg_pet_control', sprite: portraits.gu })
steps.c5_s5_report_ok = scene('gu', '给他看最开始那张。别先说这里有两个，让他自己多收一段。', { bg: 'bg_pet_control', card: 'c5_reconstruction', effect: { flag: 'c5_report_complete' }, next: 'c5_s5_review_0' })
steps.c5_s5_report_help = scene('gu', '把第一眼和转过去那眼存一起。他要是猜错，就让他自己按一次。', { bg: 'bg_pet_control', card: 'c5_reconstruction', effect: { flag: 'c5_report_complete' }, next: 'c5_s5_review_0' })
chain('c5_s5_review', [
  ['sys', '拷到一半，顾老师忽然问起第一天送药的事。'],
  ['ning', '陈伯真打了那个外卖电话。店里挤，老板把面送到侧门，汤和面分开装。陈伯还打来一通电话。'],
  ['me', '我猜猜，问您下回能不能加个蛋？', { next: 'c5_chen_reply' }],
  ['sys', '文件拷好了。你把那张画满箭头的路线图描了一遍，收进随身的本子。'],
  ['gu', '明早八点，科里晨会。你坐前排，省得我又去蓝椅子那儿捞你。'],
  ['sys', '临走，你把手机闹钟往前拨了二十分钟。', { next: 'c5_r17_update' }],
], 'c5_s5_end', { bg: 'bg_pet_center' })
finish('c5_s5_end', '最后一班，交接完毕。明早开完晨会，就该回县里了。', 'c5_shift5_done')
steps.c5_chen_reply = scene('ning', '他问我吃了没。说咱们这儿天没亮就得接电话。', { bg: 'bg_pet_center', next: 'c5_s5_review_3' })
steps.c5_r17_update = scene('sys', '县院核查组回了信。**拾帧**已暂停使用那批影像，小雷的导出权限也停了。韩经理签过的每一笔交付，院里还在逐家追。', { bg: 'bg_pet_center', next: 'c5_s5_end' })
chain('c5_r17_reply', [
  ['lei', '你那份说明我看见了。你还真把我留回执那段也写上了。', leiMessage],
  ['me', '嗯。你开公司的事也写了。', leiMessage],
  ['lei', '我知道。明早下班，老地方吃面？', leiMessage],
  ['me', '我明早还在市院。回来再约。到时候有些话，你当面跟我说。', leiMessage],
], 'c5_s5_end', { bg: 'bg_pet_center' })
chain('c5_r17_list', [
  ['sys', '你翻到最后。客户名单从一家变成了三家。那两台试用机后头，都添了“已停用”。'],
  ['han', '名单补齐了。你问我的那天，有一家第二天就要转正式合同。', { communication: 'sms', phone: portraits.han, sprite: '' }],
  ['sys', '你把那两行又读了一遍。“已停用”旁边还有一栏，**副本去向**，空着。'],
], 'c5_s5_end', { bg: 'bg_pet_center' })

// 晨会后回到日常与带教；父亲回函是可选的五句停留。
chain('c5_epi', [
  ['sys', '11月15日，早上八点四十。晨会刚散，你就看见蓝椅子上坐着个熟人。他先看表，再冲你招手。', { sprite: portraits.xu }],
  ['ning', '许师傅，九点的号，您又赶了趟早车？', { sprite2: portraits.xu }],
  ['sys', '他笑着点点头。手机上的提醒还没响，他已经把它划掉了。', { sprite: portraits.xu }],
  ['xu', '这回没绕路。门诊就在拐角，我自己过去。你今天回县里吧？一路顺风。'],
], 'c5_epi_pause', { bg: 'bg_pet_center_day_v2' })
ask('c5_epi_pause', '许建平把身边座位上的片袋挪到膝头。', [
  { icon: '✉️', text: '坐一会儿，陪他打开回函', next: 'c5_epi_4', cond: { notFlag: 'c5_father_resolved' } },
  { icon: '🚪', text: '和许建平道别，回去收拾行李', next: 'c5_epi_after_0' },
], { bg: 'bg_pet_center_day_v2', sprite: portraits.xu })
steps.c5_epi_4 = scene('sys', '许建平把片角转向你。**许守义**，一九九八年十一月。三十年前从禾川转到外地省院的，确实是他父亲。', { bg: 'bg_pet_center_day_v2', image: 'item_father_film', imageLabel: '许守义｜旧片复制件', next: 'c5_epi_5' })
steps.c5_epi_5 = scene('xu', '找了这么些年，总算有张片子写着我爸的名字了。……里头还有封信。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_6' })
steps.c5_epi_6 = scene('sys', '老工友的家人说，许守义转院后就住在他们家，二〇〇一年病逝。一起寄来的，是他前一年写给儿子的信。信封上盖着“迁址退回”。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_father_0' })
steps.c5_epi_father_0 = scene('xu', '那年车队换宿舍，我没告诉他新地址。……我还当他跟我吵完那一架，连句话都不愿意捎给我。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_father_6' })
steps.c5_epi_father_6 = scene('sys', '“这边看完就回去。”许建平把这行字又读了一遍。九点差五分，他把信放进贴身的口袋，拿着自己的复诊单，往拐角走去。', { bg: 'bg_pet_center_day_v2', image: 'cg_c5_father_letter_v2', closeup: true, effect: { flag: 'c5_father_resolved', badge: 'c5_found_name' }, next: 'c5_epi_after_0' })
// 旧尾声游标可回到短停留，不靠恢复旧游标补造阅读或奖励。
for (const id of ["c5_epi_7","c5_epi_8","c5_epi_9","c5_epi_father_1","c5_epi_father_2","c5_epi_father_3","c5_epi_father_4","c5_epi_father_5","c5_epi_xu_q","c5_epi_november","c5_epi_address"]) {
  steps[id] = scene('sys', '许建平收好自己的复诊单，父亲的回复仍放在桌边。你在旁边坐下。', { bg: 'bg_pet_center_day_v2', next: 'c5_epi_pause' })
}
chain('c5_epi_after', [
  ['ning', '等一下！这饭盒不带回去，明年你再来，还得我给你保管。'],
  ['gu', '给，小宁画的书签。这个圆我画了三遍，她拿个杯底一下就描好了。', { image: 'item_pet_bookmark', imageKind: 'object', effect: { item: 'c5_pet_bookmark', flag: 'c5_gu_gift' } }],
  ['sys', '拉起行李箱的拉杆，县里发来消息。两份附件已经收到了，最早那批片子的去向还在查。', { skipUnlessFlag: 'c5_sms_resolved', next: 'c5_epi_after_5' }],
  ['sys', '回函已经留在院里。宁宁帮你把行李推到门边。', { next: 'c5_epi_after_5' }],
  ['sys', '回函已经留在院里。宁宁帮你把行李推到门边。', { next: 'c5_epi_after_5' }],
  ['sys', '临出门，你坐回那排蓝椅子，把路线图拍给主任。老周的便笺和老钱的菜种都夹在本子里。饭盒呢？一摸，还在侧兜。'],
  ['sys', '回县后的第一个夜班。老周从**田头技术大学**打来电话，听筒里一阵桌椅挪动的响声。', { bg: 'bg_ctcontrol_ready', communication: 'call', phone: portraits.zhou }],
  ['zhou', '明早……还是小吴接班吧？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['me', '师父，您都去大学教书了。五点半的闹钟还没关啊？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['zhou', '早关了。现在五点二十九就醒了。', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['me', '……您那头怎么这么热闹？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['zhou', '学生搬椅子呢。有个小伙子在门口站了半天，问能不能凑近点儿看。哎，你今晚也带人吧？', { communication: 'call', phone: portraits.zhou, sprite: '' }],
  ['sys', '电话挂了。门口也站着一个，手里攥着一张空白交班表。你把门后的椅子拉到自己旁边。', { bg: 'bg_ctcontrol_ready', sprite: portraits.trainee, effect: { badge: 'c5_next_shift' } }],
  ['trainee', '我能坐这儿吗？刚才在门口看了半天，您屏幕上那一团是什么？'],
], 'c5_epi_teach_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_epi_teach_q', '你把带回的模体演示打开，给新人让出鼠标。', [
  { icon: '📊', text: '让他试着多加一段计数', next: 'c5_epi_teach_try' },
  { icon: '🔄', text: '让他从另一个方向找目标', next: 'c5_epi_teach_talk' },
], { bg: 'bg_ctcontrol_ready', sprite: portraits.trainee })
steps.c5_epi_teach_try = scene('trainee', '咦，刚才边上那块好像没这么亮。能再收一段吗？', { nuclearFigure: 'few', bg: 'bg_ctcontrol_ready', next: 'c5_county_counts' })
steps.c5_epi_teach_talk = scene('trainee', '从这儿看像一个。能转过去看看吗？', { nuclearFigure: 'front', bg: 'bg_ctcontrol_ready', next: 'c5_county_angles' })
steps.c5_county_counts = scene('sys', '你把鼠标推给他。他只点了一下，回头看看你，壮起胆子又连点了好几下。', { nuclearFigure: 'many', bg: 'bg_ctcontrol_ready', sprite: portraits.trainee, next: 'c5_county_counts_done' })
steps.c5_county_angles = scene('sys', '你给他让了半个座。他把画面转到侧面，伸出一根手指，又悄悄添了一根。', { nuclearFigure: 'side', bg: 'bg_ctcontrol_ready', sprite: portraits.trainee, next: 'c5_county_angles_done' })
steps.c5_county_counts_done = scene('trainee', '哎，旁边那块又淡了。您先别关，让我再看一眼。', { nuclearFigure: 'many', bg: 'bg_ctcontrol_ready', next: 'c5_county_sow' })
steps.c5_county_angles_done = scene('trainee', '两个！……您刚才看我伸一根手指头的时候，是不是笑了？', { nuclearFigure: 'side', bg: 'bg_ctcontrol_ready', next: 'c5_county_sow' })
steps.c5_county_sow = scene('sys', '天还没亮，你在旧饭盒底下扎了几个孔。老钱留给科里的那包籽，正好铺满薄薄一层。新人把休息室窗台上的书挪开，腾了个地方。', { bg: 'bg_breakroom', image: 'item_qian_seeds', imageKind: 'object', effect: { flag: 'c5_seed_sown' }, next: 'c5_county_seed_time' })
steps.c5_county_seed_time = scene('sys', '几周后的清晨，阳光刚照上窗台。新人交完班，已经拎着水壶在窗边等你了。兜里的手机振了一下。', { bg: 'ch2_bg_breakroom_day', next: 'c5_county_seed_text' })
steps.c5_county_seed_text = scene('qian', '我这边出了三棵，你那儿呢？', { bg: 'ch2_bg_breakroom_day', communication: 'sms', phone: portraits.qian, sprite: '', next: 'c5_county_sprout' })
steps.c5_county_sprout = scene('sys', '你在回复框里敲了个“1”。正要发，旁边伸过来一根手指，点了点靠右的那撮土。', { bg: 'ch2_bg_breakroom_day', image: 'cg_c5_seed_sprout_plain', imageLabel: '县院窗台｜菜种冒出新芽', closeup: true, cameraMotion: 'push', next: 'c5_county_look_again' })
steps.c5_county_look_again = scene('trainee', '老师，您再数一遍。', { bg: 'ch2_bg_breakroom_day', sprite: '', image: 'cg_c5_seed_sprout_plain', imageLabel: '县院窗台｜菜种冒出新芽', closeup: true, cameraMotion: 'settle', next: 'c5_done' })
steps.c5_done = scene('sys', '第五章·微光，完', { bg: 'ch2_bg_breakroom_day', image: 'cg_c5_seed_sprout_plain', imageLabel: '县院窗台｜菜种冒出新芽', closeup: true, cameraMotion: 'settle', effect: { flag: 'c5_done' }, end: true })

// Former lab completion badges remain visible only to players who earned them.
const legacyBadges: TrilogyChapter['badges'] = {
  c5_clock: { name: '赶不上钟的药', icon: '⌛', desc: '拨动时钟，替宁宁算了算还剩多少活度' },
  c5_same_place: { name: '同一个位置', icon: '🧩', desc: '完成PET/CT融合位置观察' },
  c5_pair_line: { name: '先是一条线', icon: '↔️', desc: '观察时间窗与符合配对怎样产生响应线' },
  c5_projection_turn: { name: '转过去才分开', icon: '🔄', desc: '用同一模体追踪SPECT多角度投影、正弦图与断层' },
  c5_counted_source: { name: '同样也会抖', icon: '📊', desc: '累计同一发射分布，观察计数涨落与重建噪声' },
}
const badges: TrilogyChapter['badges'] = {
  c5_handover: { name: '钥匙交回', icon: '🗝️', desc: '老周交回钥匙，你收好了他的便笺', hint: '第一班 · 县院交班' },
  c5_followup: { name: '下一步找谁', icon: '📞', desc: '帮钱叔把复查电话放在一找就能找到的地方', hint: '第二班 · 老钱的片袋' },
  c5_two_pockets: { name: '六点二十那班', icon: '🚌', desc: '许师傅存好复诊时间，提前买好了下一趟的票', hint: '第四班 · 许师傅的归程' },
  c5_next_shift: { name: '往里坐', icon: '🌙', desc: '回到县院，第一次给新人拉开椅子', hint: '回县后的第一个夜班' },
  c5_true_record: { name: '原记录也留着', icon: '📝', desc: '保留外渗原记录与补充说明', hint: '第二班 · 控制台的记录本' },
  c5_source: { name: '凭编号说话', icon: '🔎', desc: '主动核对数据来源、编号和授权用途', hint: '第三班 · 下班前的附件' },
  c5_old_message: { name: '来信的人', icon: '✉️', desc: '经核验确认匿名提醒的发信人', hint: '第三班 · 问问电话那头的人' },
  c5_sound_source: { name: '提示从哪儿来', icon: '🔔', desc: '和宁宁找到了走廊里响个不停的定时器', hint: '第五班 · 走廊里听一听' },
  c5_connection: { name: '能接上人', icon: '🤝', desc: '给转诊联系单添上两边的直拨号码', hint: '第五班 · 顾老师的电话簿' },
  c5_found_name: { name: '片上有名字', icon: '🎞️', desc: '陪许建平拆开那封迟到的信', hint: '许师傅有件事一直没敢办' },
  c5_postcard_reply: { name: '邮票贴哪儿', icon: '📮', desc: '用市院明信片给老周写信，收到他的菜单追问', hint: '文具架上有张银杏叶' },
  c5_window_seed: { name: '带回去种', icon: '🌱', desc: '准备育苗小盆，向老钱问清菜种怎么种', hint: '回县前，问问钱叔' },
  c5_cabinet: { name: '左边第二扇', icon: '🗄️', desc: '认出两家医院的同款柜子，又替顾老师找了一回午饭', hint: '头两班都去休息室看看' },
  c5_ticket: { name: '别买六点那班', icon: '🎫', desc: '替老钱按年份理片，在资料角找到了橡皮筋下的旧车票', hint: '钱叔的片子得按年理' },
  c5_refill: { name: '又有一瓶？', icon: '🧪', desc: '从氟-18的配送表追到发生器上那两张标签', hint: '先看送药的时间，再找两张标签' },
  c5_blue_chairs: { name: '蓝椅子往左', icon: '🪑', desc: '替拖箱子的姑娘带过路，挪过椅子，又帮宁宁改了路线图', hint: '从拖箱子的声音开始，留心蓝椅子' },
}
const cards: TrilogyChapter['cards'] = {
  c5_timing: { title: '一份药的三个时间', body: '校准、注射、采集是不同时间点。记录实际发生时间，才能核对衰变与定量信息。' },
  c5_radiation: { title: '进入哪个区域', body: '核医学中心里，注射前和注射后的患者分区等候。看看门旁的路线图，两条通道会把人带到不同的地方。' },
  c5_half_life: { title: '氟-18与110分钟', body: '氟-18的物理半衰期约110分钟。同一份活度经过一个半衰期约剩一半，两个约剩四分之一。' },
  c5_annihilation: { title: '一对光子', body: '正电子与电子湮灭常产生一对近乎相反方向的511keV光子。符合探测提供响应线信息，图像还需要重建和校正。' },
  c5_extravasation: { title: '外渗要留下记录', body: '注射外渗影响实际进入体内的示踪剂分布，可能影响图像及SUV。针眼边的鼓包、注射时间和读数，能帮医师判断这次测量受了多大影响。' },
  c5_fusion: { title: '亮点与位置', body: '钱叔肺底那粒亮点紧挨着膈肌。吸气和呼气时膈肌位置不同，两层叠偏一点，亮点就像跑到了肝顶。', image: 'pet_fusion' },
  c5_uptake: { title: '发亮不等于癌', body: 'FDG摄取可见于正常生理活动、炎症及某些肿瘤。摄取不高也不能排除所有病变，须结合临床、形态和既往检查。', image: 'pet_lung' },
  c5_data_source: { title: '资料从哪里来', body: '来源、批次、时间、首版提案、原授权与合作结算分别核对。由独立保管方确认原件，才能查清技术发起与后续使用；登录账号或一人的供述不能单独替代这些记录。' },
  c5_offline: { title: '断网以后查什么', body: '断网停止了后续外传，但此前接收的副本可能仍在。核查接收方、使用范围与衍生内容，同时保留本地证据。' },
  c5_ai: { title: '多圈进去的一小条', body: '工作站画的轮廓要是捎上了旁边的肌肉，算出的平均摄取也会跟着变。顾老师把那条边界往回拉了拉。' },
  c5_suv: { title: '同一个点，换个窗呢？', body: '标准化摄取值（SUV）衡量局部示踪剂摄取的相对水平。常用的体重法用局部活度浓度除以每单位体重的注射活度，二者衰变校正到同一时间。换显示窗不改数值，注射后等了多久、血糖和重建方法却会影响它。', image: 'pet_neck' },
  c5_delayed: { title: '傍晚再看一眼', body: '医师可根据具体问题安排延迟显像。同日变化仍须结合整体资料，不把升高、降低或不变直接等同确诊。' },
  c5_referral: { title: '检查之后的那一格', body: '钱叔要的是能打通的号码。县院值班室和市院护士站各留一部，换班以后也有人接。' },
  c5_emission: { title: '源在身体里面', body: '核医学把核素标记在药物上，观察它在体内的分布；探测器接收体内发出的光子。CT主要测量外部X射线穿过人体后的衰减，二者的投影含义不同。' },
  c5_sources: { title: '药物从哪里来', body: '医用核素可来自反应堆、回旋加速器或核素发生器。发生器从较长寿命母核产生的短寿命子核中分离所需核素。核素给出可探测信号，标记药物参与的体内过程决定观察什么功能。' },
  c5_gamma_chain: { title: '一闪，变成一格', body: 'γ相机的准直器先限制入射方向；闪烁晶体把γ光子的能量转为可见光，光电倍增管把光信号变为电信号，定位电路确定事件位置。多个事件在像素中累计成图。' },
  c5_collimator: { title: '孔里留下的方向', body: '机械准直器建立方向与图像位置的对应关系。孔的长度和宽度等几何条件影响接受方向、灵敏度与分辨率；方向选得严格，通常也会少收一些计数。' },
  c5_spect: { title: '多角度，拼出断层', body: 'SPECT在不同角度用γ相机接收发射光子。各角度形成投影，以角度和探测位置组织成正弦图，再用滤波反投影或迭代法估计体内核素分布。' },
  c5_coincidence: { title: '两端亮了，还不是一个点', body: '同次湮灭的两光子被一对探测器接收，可形成响应线LOR。常规符合探测约束的是一条线；散射会改变方向，随机符合则把不同湮灭的光子配在一起。' },
  c5_counting: { title: '同样测量，数目也会变', body: '放射性衰变是随机过程。相同条件下的计数围绕平均值涨落，符合泊松统计；累计更多有效计数可减小相对涨落，但不会自动修复运动、错位或错误的物理模型。' },
  c5_reconstruction: { title: '投影要先变成分布', body: '滤波反投影把各方向投影先滤波再反投影；迭代法从当前分布估计投影并比较实测数据，逐次修正。CT 估计 X 射线衰减，PET 和 SPECT 估计示踪剂在体内的分布。' },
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
  { title: '08｜亮处的来由', body: 'FDG与葡萄糖代谢相关。正常组织、生理活动、炎症和某些肿瘤均可出现摄取；按体重计算的标准化摄取值（SUV）用局部活度浓度和每单位体重的注射活度作比较，注意注射后时间。' },
  { title: '09｜γ相机的四段', body: '准直器限定方向，闪烁晶体产生可见光，光电倍增管转换并放大信号，定位电路把事件落到图像位置。事件累计形成分布图。' },
  { title: '10｜孔和方向', body: '机械准直器让合适方向的光子通过。孔的宽度和长度等几何条件影响分辨率与灵敏度，接收更多不一定更能分开相邻目标。' },
  { title: '11｜能量窗口', body: '闪烁事件还带有能量信息。设置能量窗口有助筛掉部分不合适的事件，窗口本身不能重新创造被拒绝的有效计数。' },
  { title: '12｜从角度到断层', body: 'SPECT每个角度取得一幅发射投影，把同一横断面的角度和探测位置组织成正弦图，再重建核素分布。单一投影里的重叠不等于同一个位置。' },
  { title: '13｜解剖与功能', body: '同次PET/CT把摄取分布与解剖结构对应。胸腹交界处的呼吸差异会造成融合错位，要回原图与多平面确认。' },
  { title: '14｜光子在途中', body: '体内光子到达探测器前可能衰减或散射。PET/CT利用CT数据进行衰减校正，不能把未经校正的体外计数直接当核素浓度。' },
  { title: '15｜标准化摄取值 SUV', body: '按体重计算时，SUV 比较的是局部活度浓度与注射活度在全身体重中平均分配的水平。读数较高表示这里相对聚集得多。炎症也会摄取 FDG，单凭一个数分不出良恶性。' },
  { title: '16｜三台机器，各在算什么', body: 'CT 用穿过身体的 X 射线估计衰减分布。常规 SPECT 用准直器选方向，PET 靠符合探测找响应线，两者都估计体内的放射性分布。混合设备的 CT 还可以帮助定位和衰减校正。' },
  { title: '17｜同样条件也会涨落', body: '衰变事件是随机的。重复测量同一放射源，计数围绕平均值上下变化，符合泊松统计；相对涨落会随有效累计计数增加而减小。' },
  { title: '18｜累计的取舍', body: '多收集有效事件有助减轻计数噪声，但时间、运动与其他误差仍有取舍。计数不同于活度：探测效率、衰减和测量时间也影响读数。' },
  { title: '19｜同一份投影，重新估计', body: '滤波反投影先对投影滤波再反投影；迭代法比较预测投影与实测数据逐次修正。换重建方法不等于重新向患者采集。' },
  { title: '20｜不是无限小的点', body: '正电子在湮灭前有行程，光子方向也并非严格180°。TOF用到达时间差进一步约束响应线上的区段，不会把有限分辨率变成一个无误差的点。' },
  { title: '21｜同样是锝-99m', body: '锝-99m 发出的主要 γ 光子能量约为 140 keV。吴叔的 MDP 浓聚在成骨活跃的部位，愈合中的骨折也会显影。秦姨做心肌灌注 SPECT 时，锝标记的则是 MIBI。' },
  { title: '22｜秦姨的两组图', body: '铷-82 由锶-82／铷-82 发生器提供。静息和负荷下分别看心肌灌注，比较供血变化。心电门控按心动周期分组，能看心室壁运动。左室每搏射出的血量占舒张末容积的比例，就是左室射血分数。' },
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

// Only the matching break offers these detours. lastShift is zero-based and
// closes sales at settlement, before the next shift can strand a new purchase.
// 小插曲和病例保留原五班的旧游标，回到原先同一班的下一段。
steps.c5_s1_ning_0.text = '愣在门口干吗？进来呀。'
steps.c5_s1_ning_0.next = 'c5_decor_0'
chain('c5_decor', [
  ['me', '我刚才差点去开左边第二个柜子。我们县院的休息室也长这样，连这块绿墙裙都一模一样。'],
  ['ning', '那你们那柜门是不是也得先把冰箱挪开才能开全？'],
  ['me', '……你去过？'],
  ['ning', '两家都是**同一个承包商**装的。谁的关系，你懂的。'],
  ['sys', '你正等她往下说，宁宁伸手拧开了微波炉。嗒，嗒，又是嗒。', { sprite: portraits.ning }],
  ['ning', '别看我，听这个。你们那台也响吗？'],
], 'c5_s1_ning_1', { bg: 'bg_breakroom' })

steps.c5_s1_physics_5.next = 'c5_noodle_0'
chain('c5_noodle', [
  ['chen', '护士啊，我要一碗光面，连油都不放，也不成？', { communication: 'call', phone: portraits.chen, sprite: '', caseId: 'c5_meal' }],
  ['ning', '陈伯，您可别跟我讨价还价了。明早做完再吃，您那壶里装的什么？', { communication: 'call', phone: portraits.chen, sprite: '' }],
  ['chen', '白开水。哎，你再问一句，我这早饭就只剩个壶了。', { communication: 'call', phone: portraits.chen, sprite: '' }],
  ['me', '他还挺会砍价。咱们要看的就是**葡萄糖代谢**，他要先来碗面……'],
  ['gu', '那血糖、胰岛素都跟着变。肌肉也会抢着收 **FDG**。咱明早要看的地方反倒不容易看清。'],
  ['ning', '那家店早上挤得很。我把送餐电话发给陈伯了，还特地加了四个字，**做完再吃**。'],
], 'c5_r17_note_0', { bg: 'bg_pet_control' })

steps.c5_s2_leak_1.text = '这里留了一部分药，那拿整针去算**标准化摄取值（SUV）**，不就算偏了？'
steps.c5_s2_pair_done.next = 'c5_pair_chat_0'
chain('c5_pair_chat', [
  ['me', '那要是两颗光子本来就不是一对，恰好都赶进这个**时间窗**，机器也认？'],
  ['gu', '嗯，叫**随机符合**。还有一种，原本是一对，可有一颗半路拐了个弯。'],
  ['me', '**散射符合**！那两头一连，线就画偏了。'],
  ['ning', '二位，钱叔醒了。刚问我，种子能不能带进机房。'],
], 'c5_s2_acquire', { bg: 'bg_pet_control_day_v2' })

// 单光子室沿用同一组轴位 CT、SPECT、融合图。方向按屏幕说，部位由顾老师指出。
const heel = { image: 'c5_spect_heel', imageLabel: '方姨 · CT ／ SPECT ／ 融合' }
const ankle = { image: 'c5_spect_ankle', imageLabel: '陈教练 · CT ／ SPECT ／ 融合' }
steps.c5_s3_late_0.next = 'c5_heel_0'
chain('c5_heel', [
  ['sys', '门外一阵轮子响。一个姑娘把拉杆箱横过来，给妈妈垫着脚。', { sprite: portraits.daughter, sprite2: portraits.mother, caseId: 'c5_heel' }],
  ['daughter', '妈，鞋后跟都踩平了。您就不能换双新的吗？', { sprite2: portraits.mother }],
  ['mother', '新的硬，一碰这儿就疼。倒是这箱子好，走累了随时能搁脚。'],
  ['ning', '方姨，上午打完针拍的那张，顾医生想再看清楚点。咱们进去补几张断层，箱子我来看。'],
  ['daughter', '隔壁那台也能拍骨头吧？我看两扇门上都写着 CT。'],
  ['gu', '今天给您妈妈打的是**锝-99m 标记的骨显像剂**，得用这两块平板来接。隔壁那圈等的信号不一样。', { image: 'cg_c5_spect_room', closeup: true }],
  ['sys', '方姨躺好，双脚伸进两块探头之间。', { scan: { kind: 'spect', label: '方姨｜足跟 SPECT/CT', durationMs: 3000, positioningImage: 'cg_c5_spect_scan' } }],
  ['me', '隔壁 PET 要等一对，这边 **SPECT**，一颗就算？', { bg: 'cg_c5_spect_room' }],
  ['gu', '对。**PET** 靠两头的**符合探测**找方向。这台 γ 相机收**单个光子**，你刚试过，靠什么挡住斜着来的？'],
  ['me', '那块密密麻麻全是孔的**准直器**。'],
  ['sys', '方姨穿好鞋去了候诊区。顾老师调出同一层的三幅图。中间那张，颜色越黑，摄取越高。', heel],
], 'c5_heel_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_heel_q', '“她说一穿新鞋就疼。看看右边，那团最亮的落在哪儿？”', [
  { icon: '🔍', text: '靠下，鞋后帮碰到的地方', next: 'c5_heel_located' },
  { icon: '🔍', text: '靠上，脚背那一带', next: 'c5_heel_compare' },
], { ...heel, sprite: portraits.gu, bg: 'cg_c5_spect_room' })
steps.c5_heel_located = scene('gu', '对，下面那团白亮的，正好在**跟腱连着跟骨**的地方。', { ...heel, effect: { skill: 1 }, next: 'c5_recon_0' })
steps.c5_heel_compare = scene('gu', '上面那块也偏红。再找找中间那张最黑的一团，移到右图，在下面，紧贴着**跟骨**。', { ...heel, next: 'c5_recon_0' })
steps.c5_heel_help = scene('gu', '看左边，下半截那块长长的骨头是**跟骨**。平移到右边，最亮的刚好贴着它的后沿。', { ...heel, next: 'c5_recon_0' })
chain('c5_recon', [
  ['gu', '我把这个位置标给骨科，让他们再按按这儿，看是不是她说的那个痛点。', heel],
  ['me', '我在县里学 CT，第一天也在看**正弦图**。三台机器，最后都得把投影拼回去？'],
  ['gu', '对。你们 CT 隔着人照过去，看 **X 射线衰减**了多少。咱们 PET 和 SPECT 呢？'],
  ['me', '往外数光子，算出**示踪剂分布**。那以前写的**滤波反投影**还能用？'],
  ['gu', '能，你刚才转模体看的就是。病人的片子，我们这两台更常用**迭代重建**。先猜一版，算算探头该收到多少，跟实测的比一比，再改。'],
  ['me', '我明白了。要猜探头能收到多少，一台得考虑准直孔，另一台得考虑两头配对。'],
  ['sys', '出门时，姑娘一手挽着妈妈，一手拖着箱子。方姨突然站住，朝你招手。', { sprite: portraits.mother, sprite2: portraits.daughter, bg: 'bg_pet_center_day_v2' }],
  ['mother', '你们楼下那排蓝椅子，能不能再往电梯口挪两把？'],
  ['me', '我去跟护士站说。您先坐，我把箱子拉过来。'],
  ['daughter', '妈，幼儿园那边我去接，您今天歇一天。', { sprite2: portraits.mother }],
  ['ning', '那就辛苦你啦。方姨做了**骨显像**，今天先跟小朋友、孕妇离远点儿。您这脚也少走几步，我叫辆轮椅送您下楼。', { sprite2: portraits.mother }],
], 'c5_s3_between_hub', { bg: 'cg_c5_spect_room' })

ask('c5_s3_between_hub', '电梯载着方姨母女下楼了。下一拨来取片的人还没到。', [
  shopStop('买点吃的'),
  { icon: '🪑', text: '护士站：帮宁宁挪两把蓝椅子', next: 'c5_chairs_0', cond: { notFlag: 'c5_chairs_moved' } },
  generatorLabels,
  { icon: '🚪', text: '回候诊区，接下一位', next: 'c5_rib_0' },
], { bg: 'bg_pet_center_day_v2' })
chain('c5_chairs', [
  ['ning', '你看，刚才方姨扶着墙，一直挪到这儿才有地方坐。就放这边吧。'],
  ['sys', '你跟宁宁一人搬了一把，靠墙摆好。中间留了个空，刚好能停一辆轮椅。', { effect: { flag: 'c5_chairs_moved' } }],
], 'c5_s3_between_hub', { bg: 'bg_pet_center_day_v2' })

steps.c5_s4_clinical_4.next = 'c5_suv_chat_0'
const neck = { image: 'pet_neck', imageLabel: '许建平 · 颈部 PET/CT' }
chain('c5_suv_chat', [
  ['gu', '你把显示窗调一调，它能比现在亮一倍。你猜量出来的数变不变？', neck],
  ['me', '没变。**SUV**，**标准化摄取值**……我一直想问，跟谁比才算高啊？', neck],
  ['gu', '这台按体重算。假如打进去的药按体重摊到全身，每克能分到多少？拿这儿每克的**活度**跟它比。', neck],
  ['me', '那要是 **SUV** 等于三，就相当于平均那份的三倍。', neck],
  ['gu', '对。心肌也能很亮，炎症也能。**摄取得多**，光凭这一条，还说不清为什么。', neck],
], 'c5_s4_clinical_5', { bg: 'bg_pet_control_day_v2' })

// 返场给玩家一次自己调图的机会，认对解剖位置即可，病例照常交接。
steps.c5_s5_counting_done.next = 'c5_coach_0'
chain('c5_coach', [
  ['sys', '你正要关掉演示，门外“咚”的一声，接着又是两声。一个穿运动服的年轻人把掉地上的篮球捞了起来。', { bg: 'bg_pet_center_day_v2', sprite: portraits.coach, caseId: 'c5_ankle' }],
  ['coach', '我来取结果。您别看我拿着球，我今天真没上场。'],
  ['ning', '陈教练，您上回怎么伤的？'],
  ['coach', '我给学生示范怎么落地不崴脚。嗯，就那一下。现在内侧这块骨头还疼。'],
  ['sys', '顾老师在隔壁叫你。他调出了陈教练刚做完的骨显像，这回没把手搁在屏幕上。', { bg: 'cg_c5_spect_room', sprite: portraits.gu }],
], 'c5_coach_q', { bg: 'bg_pet_center_day_v2' })
ask('c5_coach_q', '“上回方姨的脚跟在下面。这次先看中间，最黑的那一团，能在右边找着吗？”', [
  { icon: '🔍', text: '屏幕左边，紧贴大块骨头的边缘', next: 'c5_coach_found' },
  { icon: '🔍', text: '屏幕右边，那块小骨头上', next: 'c5_coach_again' },
], { ...ankle, bg: 'cg_c5_spect_room', sprite: portraits.gu })
steps.c5_coach_found = scene('gu', '嗯，**内踝**，就是他指的那边。等我一下，我把这层打出来。', { ...ankle, effect: { skill: 1 }, next: 'c5_coach_after_0' })
steps.c5_coach_again = scene('gu', '右边那块小的是腓骨。最亮的在屏幕左边，落在胫骨的**内踝**，正是他指的那边。', { ...ankle, next: 'c5_coach_after_0' })
chain('c5_coach_after', [
  ['sys', '顾老师把片子指给陈教练看，交代他带去骨科复诊。话还没说完，球又从他胳膊底下溜了。', { sprite: portraits.coach }],
  ['coach', '……完了，我保证，回去就把球锁器材室。'],
], 'c5_s5_qian_0', { bg: 'bg_pet_center_day_v2' })

const petShopExtras: NonNullable<TrilogyChapter['shopItems']> = [
  { id: 'c5_beef', name: '开罐酱牛肉', price: 35, desc: '第二班，趁钱叔休息，去休息室开罐。记得数清楚有几片。', image: 'item_beef', use: 'c5_beef_used', lastShift: 1 },
  { id: 'c5_fruit', name: '水果贴纸', price: 15, desc: '第四班，在候诊区给许师傅的片袋做个记号。', image: 'item_c3_stickers_v2', use: 'c5_fruit_used', lastShift: 3 },
]

// 候诊、交接的空档，顺着前一个人的问题看下一张片。只用原有对白和指图选择。
const controlDay = { bg: 'bg_pet_control_day_v2' }
const lobbyDay = { bg: 'bg_pet_center_day_v2' }
const breastMip = { image: 'c5_breast_mip', imageLabel: '林姐 · 全身 FDG PET' }
const breastAxial = { image: 'c5_breast', imageLabel: '林姐 · 左乳与左侧腋窝' }
steps.c5_s2_pre_4.next = 'c5_lin_0'
chain('c5_lin', [
  ['sys', '排在钱叔前面的林姐做完了。她问能不能拍张照片。顾老师点点头，把她的片子放到全屏。', { sprite: portraits.lin, caseId: 'c5_breast' }],
  ['lin', '我闺女在外地，说让我有结果就拍给她……等等，我明明查的是乳腺，怎么脑袋黑成这样？', breastMip],
  ['gu', '别急，您看我的手。脑子平时就很费糖，用这种药拍，**正常脑组织**也能这么黑。', breastMip],
  ['lin', '那下面这一大坨呢？也是正常的？', { ...breastMip, next: 'c5_lin_q' }],
  ['me', '您指的这块在**膀胱**里。一部分显像剂跟着尿到了这里。', breastMip],
  ['gu', '林姐，您这次来做**乳腺癌分期**，我们得顺着红箭头往上，再看看蓝箭头那儿。', breastMip],
  ['gu', '我给您切开看。上面这张是左乳，下面这张是同侧**腋窝淋巴结**。两处我都标好了，外科那边也能调出来。', breastAxial],
  ['lin', '那我先不拍了。她跟我一样，准得吓一跳。您刚才讲的，还能再讲一遍吗？我想让她也听听。'],
  ['sys', '你把门轻轻带上。电话刚通，林姐就把手机递给顾老师，又缩回了手。', { sprite: portraits.lin, sprite2: portraits.gu }],
  ['lin', '上回她一听见那个“癌”字，就要辞了工作回来。您等一下，我先跟她说。'],
  ['gu', '好，您先说。我在这儿等着。', { sprite2: portraits.lin }],
  ['lin', '喂，囡囡，妈在呢。你找支笔，顾医生再讲一遍，咱俩一起记。', { sprite2: portraits.gu }],
], 'c5_s2_hub', controlDay)
ask('c5_lin_q', '林姐指着最下方正中那团黑影。顾老师朝你点点头，等你先认位置。', [
  { icon: '🔍', text: '盆腔正中，像是膀胱', next: 'c5_lin_bladder' },
  { icon: '🔍', text: '左右两肾的影子叠在了一起', next: 'c5_lin_kidneys' },
], { ...controlDay, ...breastMip, sprite: portraits.gu })
steps.c5_lin_bladder = scene('gu', '嗯。林姐，您刚才最担心的这团，咱们知道它怎么来的了。', { ...controlDay, ...breastMip, effect: { skill: 1 }, next: 'c5_lin_4' })
steps.c5_lin_kidneys = scene('gu', '肾在上面，腰两边那一对。再往下看，尿最后存在哪儿？', { ...controlDay, ...breastMip, next: 'c5_lin_4' })
steps.c5_lin_guide = scene('gu', '先找腰两旁的肾。顺着尿液往下走，最后都汇到她指的那儿。', { ...controlDay, ...breastMip, next: 'c5_lin_4' })

const boneWhole = { image: 'c5_bone_whole', imageLabel: '吴叔 · 全身骨显像，前位与后位' }
const boneRib = { image: 'c5_bone_rib', imageLabel: '右侧第 5 肋 · 右上 CT，右下融合' }
chain('c5_rib', [
  ['sys', '顾老师刚喊了声“吴师傅”，就有位大叔扶着椅背站起来，一只手捂着右边肋骨。', { sprite: portraits.rib, sprite2: portraits.gu, caseId: 'c5_rib' }],
  ['rib', '前列腺那边还没治利索，又说我骨头上有个点。已经跑到这儿来了？'],
  ['gu', '我也正要找您。给您做**全身骨扫描**，拍到这儿有个黑点。正面看得最清楚。', boneWhole],
], 'c5_rib_q', lobbyDay)
ask('c5_rib_q', '吴叔隔着衣服，往黑点那儿比了一下。', [
  { icon: '💬', text: '「您刚才怎么一直捂着这儿？」', next: 'c5_rib_bump' },
  { icon: '🔎', text: '找出刚补拍的局部断层', next: 'c5_rib_slice' },
], { ...lobbyDay, ...boneWhole, sprite: portraits.rib })
steps.c5_rib_bump = scene('rib', '上个月我踩凳子换灯泡，下来少踩了一阶，正磕在椅背上。您说这也算？', { ...lobbyDay, next: 'c5_rib_read_0' })
steps.c5_rib_slice = scene('me', '找着了。右下角，**SPECT** 亮的地方，刚好叠在 CT 上那道小鼓包上。', { ...lobbyDay, ...boneRib, next: 'c5_rib_read_0' })
chain('c5_rib_read', [
  ['gu', '您看这根肋骨，断过，正在长。咱们用的 **锝-99m 标记的 MDP**，哪儿有新骨在长，哪儿就容易显出来。', boneRib],
  ['rib', '……我刚才都不敢给家里打电话，还以为是转移了。回去能不能就说磕的，别说怎么磕的？'],
  ['ning', '怎么，家里不让您换灯泡？'],
  ['rib', '灯泡让换。家里有梯子，我嫌远。'],
], 'c5_s3_late_1', lobbyDay)

const osteo = { image: 'c5_osteo', imageLabel: '小峻 · 左图骨显像，右图 FDG PET' }
steps.c5_s4_clinical_3.next = 'c5_jun_0'
chain('c5_jun', [
  ['sys', '许建平睡着了。候诊区，十六岁的小峻伸直了右腿，特意把过道那头空出来。', { sprite: portraits.jun, caseId: 'c5_osteo' }],
  ['jun', '能帮我跟医生说一声吗？叫我名字就行，别叫“那个骨肉瘤”。'],
  ['me', '好。小峻，顾医生来了。', { sprite2: portraits.jun }],
  ['jun', '我爸说手术前得看全身。可我上回也从头拍到脚了啊。'],
  ['gu', '小峻，咱们把两回的片子并排放。先看你右膝盖上面这一段。', { ...osteo, next: 'c5_jun_q' }],
  ['me', '上回做**骨显像**，看这一带骨头长得有多忙。这次换了 **¹⁸F-FDG**，看哪些地方用糖多。', osteo],
  ['gu', '两份合起来看，还得看看别处。你爸问手术能不能保住膝盖，得等骨科对着这儿的 MRI 一起看。', { image: 'c5_osteo_fusion', imageLabel: '小峻 · 右股骨远端，术前 PET/CT' }],
  ['jun', '那待会儿他问的时候，能让我也坐里面吗？上次他出来就跟我说了四个字，回家吃饭。'],
  ['ning', '给你留着呢。小峻，腿先别收，我从那边走。', { next: 'c5_jun_seat_0' }],
  ['sys', '护士站的计时器响了。宁宁去摄取室叫许建平，你回机房铺好床单。'],
], 'c5_s4_acquire', lobbyDay)
ask('c5_jun_q', '对着同一条腿，你注意到哪儿不一样？', [
  { icon: '🔍', text: '两张黑影连成一片，范围也一样', next: 'c5_jun_same' },
  { icon: '🔍', text: '左图连成一片，右图深浅不一', next: 'c5_jun_diff' },
], { ...lobbyDay, ...osteo, sprite: portraits.gu })
steps.c5_jun_same = scene('gu', '都在右膝上方，你再看 B 图，最黑的几块之间还隔着浅色。', { ...lobbyDay, ...osteo, next: 'c5_jun_5' })
steps.c5_jun_diff = scene('gu', '嗯，小峻问得好。拍的地方一样，咱们看的东西可不同。', { ...lobbyDay, ...osteo, effect: { skill: 1 }, next: 'c5_jun_5' })
steps.c5_jun_guide = scene('gu', '看画面靠左那条腿。膝盖往上，A 图黑成一片，B 图却深一块浅一块。', { ...lobbyDay, ...osteo, next: 'c5_jun_5' })
chain('c5_jun_seat', [
  ['sys', '小峻的爸爸一进门，你就把靠过道的椅子拉了出来。小峻撑着扶手坐下。', { sprite: portraits.jun }],
  ['gu', '小峻，今天你先问。', { sprite2: portraits.jun }],
  ['jun', '我想问，要是能保住膝盖……以后我还能骑车上学吗？'],
  ['sys', '顾老师在转给骨科的单子上写下“骑车上学”，把那一行转给小峻看。他点点头。', { sprite: portraits.gu, sprite2: portraits.jun }],
], 'c5_s4_between_hub', lobbyDay)
ask('c5_s4_between_hub', '小峻和爸爸一起去了骨科。许师傅还在摄取室歇着，离叫号还有一阵。', [
  shopStop('到楼下逛逛'),
  routeMap, autoContour,
  { icon: '📖', text: '值班室：翻翻旧书', next: '@book' },
  { icon: '🚪', text: '回机房，准备接许师傅', next: 'c5_jun_9' },
], lobbyDay)

const perfusion = { image: 'c5_heart_ab', imageLabel: '秦姨 · 每组左列负荷，右列静息' }
steps.c5_s5_0.text = '11月14日下午。电梯口多了两把蓝椅子。一位阿姨坐在上面歇脚，手里攥着两次检查的单子。'
steps.c5_s5_0.bg = lobbyDay.bg
steps.c5_s5_0.sprite = portraits.qin
steps.c5_s5_0.next = 'c5_heart_0'
chain('c5_heart', [
  ['qin', '我就爬楼梯的时候胸口发紧，一坐下就好了。你们两回都让我躺着拍，能拍着吗？', { caseId: 'c5_heart' }],
  ['gu', '还记得打完药那会儿，您说跟刚爬完楼一样吗？那会儿给心脏加了**负荷**，我们就想看跟歇着比，哪一块供血跟不上。'],
  ['sys', '顾老师把两次**心肌灌注**图并排打开。左边一组是上次用**锝-99m 标记的 MIBI** 做的 SPECT。右边是今天的**铷-82 PET**。', perfusion],
  ['gu', '上回左边这组看着挺匀。来，你帮秦姨比比今天拍的这两张。对，就看白箭头指的那一段。', { ...perfusion, next: 'c5_heart_q' }],
  ['qin', '难怪我一坐下就舒服了。那上回怎么没直接做这个？我看两张收费单，差了不少钱呢。', perfusion],
  ['gu', '查心肌供血，**SPECT 通常比 PET 便宜**，能做的医院也多。很多人查一回就清楚了。您这上楼还是胸闷，才换个办法再看看。', { ...perfusion, next: 'c5_heart_send' }],
  ['qin', '我可算没白跑。走，今天我知道电梯在哪儿了。', { next: 'c5_qin_leave' }],
  ['me', '顾老师，我刚看了眼瓶签。**铷-82** 半衰期才 **75 秒**？赶上陈伯那趟送药车，怕是连医院大门都出不了。', { bg: controlDay.bg }],
  ['gu', '所以这儿就有台**发生器**。铷跟钾有点像，跟着血流进心肌。要用的时候，现取。'],
  ['me', '刚才那两组都在比供血。旁边这颗会跳的心，是拿哪两张拼的？'],
  ['gu', '得看心电图。把好多次心跳里同一个时刻收到的信号归到一格，按顺序放出来。你看，左心室缩小了。', { nuclearFigure: 'heart' }],
  ['me', '**心电门控**！舒张末装了这么多，一收缩，打出去的占几成，就是**左室射血分数**。', { nuclearFigure: 'heart' }],
  ['gu', '嗯。刚才你盯着屏幕看，没发现我把上回的模体也调出来了吧？这回，里面多了个东西。'],
], 'c5_s5_1', lobbyDay)
ask('c5_heart_q', '你把 B 组左边的负荷图和右边的静息图来回比了两遍。箭头那段心肌呢？', [
  { icon: '🔍', text: '负荷时偏淡，静息时补上了', next: 'c5_heart_reversible' },
  { icon: '🔍', text: '两边同一处都偏淡', next: 'c5_heart_fixed' },
], { ...lobbyDay, ...perfusion, sprite: portraits.gu })
steps.c5_heart_reversible = scene('gu', '对，歇下来那圈又匀了。秦姨，您一使劲，这一小块的血就供不太上了。', { ...lobbyDay, ...perfusion, effect: { skill: 1 }, next: 'c5_heart_4' })
steps.c5_heart_fixed = scene('gu', '右边这圈再看一眼，缺口补上了。秦姨，这一块是**负荷时灌注减低**，歇下来就好多了。', { ...lobbyDay, ...perfusion, next: 'c5_heart_4' })
steps.c5_heart_guide = scene('gu', '就看 B 组第一排圆圈的右上角。负荷时淡了一截，静息时又匀了。秦姨，这就跟您上楼时犯的胸闷对上了。', { ...lobbyDay, ...perfusion, next: 'c5_heart_4' })
steps.c5_heart_send = scene('gu', '两组我都发给心内科了。您一会儿过去，他们就能看。', { ...lobbyDay, next: 'c5_heart_6' })
steps.c5_qin_leave = scene('sys', '秦姨进了电梯，还隔着门缝朝你摆了摆手。回到控制室，顾老师已经把两组片子调回了屏幕上。', { ...controlDay, next: 'c5_heart_7' })

function installPetShopStories(nodes: TrilogyChapter['steps'], awards: TrilogyChapter['badges'], cast: Record<string, string>) {
  nodes.c5_s2_hub.choices!.splice(-1, 0, {
    icon: '🥫', text: '休息室：打开那罐酱牛肉', next: 'c5_beef_0',
    cond: { item: 'c5_beef', notFlag: 'c5_beef_used' }, effect: { loseItem: 'c5_beef', flag: 'c5_beef_used' },
  })
  awards.c5_just_one = { icon: '🥢', name: '就借一片', desc: '帮顾老师数清楚那一筷子到底夹了几片', hint: '休息室里别开罐头' }
  chain('c5_beef', [
    ['sys', '拉环刚一响，旁边就伸过来一双筷子。', { sprite: cast.gu }],
    ['gu', '借我一片。'],
    ['me', '借？那您打算怎么还？'],
    ['gu', '我闺女在家管这个。借她一颗糖，第二天得原样还一颗。你数好啊。'],
    ['sys', '他小心翼翼地夹起一片。底下又跟上来四片。', { sprite: cast.gu }],
    ['gu', '……要不你先把秤拿来。', { effect: { badge: 'c5_just_one' } }],
  ], 'c5_s2_hub', { bg: 'ch2_bg_breakroom_day' })

  const sticker: Choice = {
    icon: '🍇', text: '候诊区：让许师傅挑张水果贴', next: 'c5_fruit_0',
    cond: { item: 'c5_fruit', notFlag: 'c5_fruit_used' }, effect: { loseItem: 'c5_fruit', flag: 'c5_fruit_used' },
  }
  nodes.c5_s4_hub.choices!.splice(-1, 0, sticker)
  nodes.c5_s4_between_hub.choices!.splice(-1, 0, { ...sticker, text: '带上水果贴，接许师傅进机房' })
  awards.c5_grapes = { icon: '🍇', name: '这一袋，葡萄', desc: '和许师傅约好下回认哪只片袋', hint: '两只片袋怎么分得清？' }
  chain('c5_fruit', [
    ['sys', '许建平把两只一模一样的片袋并排放好。你撕开一张水果贴，递过去让他挑。', { sprite: cast.xu }],
    ['xu', '要那串葡萄。贴最近这袋，下回来我一眼就能找着。'],
    ['me', '我还以为您会挑最大的那个苹果。'],
    ['xu', '以前跑长途，拉过一车葡萄。卸完货，回来一路上，车里还是甜的。'],
    ['sys', '他把葡萄贴在袋口，用大拇指把每一粒都按了一遍。', { sprite: cast.xu, effect: { badge: 'c5_grapes' } }],
  ], 'c5_s4_hub', { bg: 'bg_pet_center_day_v2' })
}

function petShopEcho(id: string, step: TrilogyStep, state: GameState): TrilogyStep | undefined {
  if (id === 'c5_epi_2' && state.flags.c5_fruit_used) {
    const text = state.flags.c5_s4_map_done
      ? '他一手扬起宁宁的手绘路线图，一手拍拍贴着葡萄的片袋。“从左边过来，可近了。这袋也没拿错。”'
      : '他举起贴着葡萄的片袋。“早上天还没亮，我老伴问我拿哪袋。我说，拿串葡萄。她还真去开冰箱了。”'
    return { ...step, text }
  }
  if (id === 'c5_epi_after_0' && state.flags.c5_beef_used)
    return { ...step, text: '哎，饭盒！顾老师给你装了五片酱牛肉，非叫我看着你点清楚。你俩谁欠谁钱啊？' }
}

// Keep the six scored readings balanced in story order. Each pattern and its
// inverse avoid both three identical positions in a row and strict alternation.
const readings = ['c5_lin_q', 'c5_heel_q', 'c5_jun_q', 'c5_s4_read_q', 'c5_heart_q', 'c5_coach_q']
const layouts = ['001011', '001101', '010011', '010110', '011001', '011010']
function readingChoices(id: string, choices: Choice[], state: GameState): Choice[] {
  const index = readings.indexOf(id)
  const run = state.dlc?.ch5?.chapter?.runId ?? 'ch5'
  if (index >= 0) {
    const draw = Math.floor(hash(state.seed, run + ':case-order') / 0x100000000 * layouts.length * 2)
    const layout = layouts[Math.floor(draw / 2)]
    const position = Number(layout[index]) ^ (draw & 1)
    const correct = choices.findIndex(choice => steps[choice.next]?.effect?.skill === 1)
    return correct === position ? choices : [...choices].reverse()
  }
  // The two unscored observations can vary too. Locations and actions stay put.
  if (id === 'c5_s1_order_q' || id === 'c5_s2_image_q') {
    return hash(state.seed, run + ':' + id) >= 0x80000000 ? [...choices].reverse() : choices
  }
  return choices
}

function adapt(id: string, step: TrilogyStep, state: GameState): TrilogyStep {
  if (step.choices?.length === 2) {
    const choices = readingChoices(id, step.choices, state)
    if (choices !== step.choices) return { ...step, choices }
  }
  const shopEcho = petShopEcho(id, step, state)
  if (shopEcho) return shopEcho
  const f = state.flags
  const fatherReplyAvailable = (f.c3_xu_query_started || f.c4_father_transfer || f.c5_father_applied) && !f.c5_father_resolved
  if (id === 'c5_apply_0' && f.c4_nuclear_training_ready) return { ...step, text: '2028年11月，县院。陈伯来电话问市院怎么走。一想到自己明天也得去报到，你赶紧摊开地图。', next: 'c5_training_depart_0' }
  if (id === 'c5_apply_0' && state.dlc?.ch4?.chapter?.done) return { ...step, text: '2028年10月，县院。陈伯从市院打来电话。“我怎么又走到核磁室了？”你翻出去年进修的本子。核磁室旁边那栋楼，偏偏没画。' }
  if (id === 'c5_training_depart_0' && f.c4_nuclear_training_ready) return { ...step, text: '11月2日下午。明天起，你要去澜江市三甲医院核医学中心跟五个班。两周的行李挤在一只小箱子里。' }
  if (id === 'c5_pro_note_0' && f.c2_payoff_zhou_cup) return { ...step, text: '老周瞥了一眼你手里那只旧杯子。“我给你的？嚯，盖子还在呢。”你把便笺夹进本子里。' }
  if (id === 'c5_pro_receiving_0' && f.zhou_truth) return { ...step, text: '门口站着位穿旧外套的老人。你认出他是2024年老周照顾过的那位。今天申请单夹着临时身份条码，证件栏还等着补齐。' }
  if (id === 'c5_s2_0' && state.dlc?.dr?.served?.includes('p_qian')) return { ...step, text: '11月5日下午。老钱还是提着那只片袋，比你在县院DR白班见到的时候又鼓了一层。宁宁给他挪来椅子。' }
  if (id === 'c5_s2_1' && state.dlc?.dr?.served?.includes('p_qian')) return { ...step, text: '是你啊。上回那张片子还在底下压着呢。今天的单子我倒找不着了。', voice: undefined }
  if (id === 'c5_s2_result_4' && f.c5_contact_phone) return { ...step, text: '老钱试着只打了个“复”，电话就跳了出来。他又搜了一遍，这才笑着从袋底摸出两包菜种，塞到你手里。' }
  if (id === 'c5_s2_result_4' && !f.c5_contact_tab) return { ...step, text: '老钱把联系单放在最外边，顺手从袋底摸出两包菜种塞给你。' }
  if (id === 'c5_qian_home' && state.dlc?.ch5?.chapter?.visited.includes('c5_qian_promise_1')) return { ...step, speaker: 'me', sprite: 'me', sprite2: portraits.qian, text: '顾老师，钱叔托我先问一句。他今天能回家吗？' }
  if (id === 'c5_s2_evening_2' && state.dlc?.ch5?.chapter?.visited.includes('c5_s2_worry')) return { ...step, text: '他上回住了半个月。刚才听说能回家，手里那张单子才舍得摊开。' }
  const visited = state.dlc?.ch5?.chapter?.visited
  // These callbacks happen inside optional visits. Use the current playthrough's
  // flags, never a badge, inventory item or outcome from an earlier run.
  if (id === 'c5_s2_food_1' && f.c5_s1_ning_done) return { ...step,
    text: '别挪冰箱！左边第二个柜子我翻过了。顾老师，您闺女刚来电话，说您的饭还在家里玄关呢。',
    effect: { ...step.effect, badge: 'c5_cabinet' } }
  if (id === 'c5_s2_index_2' && f.c5_qian_sorted) return { ...step,
    text: '那根松松的橡皮筋底下还压着张旧车票。翻过来，背面一行小字。“明年别买六点那班，没座。”',
    effect: { ...step.effect, badge: 'c5_ticket' } }
  if (id === 'c5_s3_number_1' && f.c5_schedule_seen) return { ...step,
    text: '上回配送表上那瓶氟-18，路上耽搁一会儿就少一截。这台倒好，昨天刚取过，今天怎么又有一瓶？' }
  if (id === 'c5_s3_number_2' && f.c5_schedule_seen) {
    step = { ...step, effect: { ...step.effect, badge: 'c5_refill' } }
  }
  if (id === 'c5_s4_map_2' && f.c5_s1_hall_done && f.c5_chairs_moved) {
    step = { ...step, text: '就画咱俩搬的那两把椅子。上回你带那姑娘走的哪个小门？来，给许叔也标上。', effect: { ...step.effect, badge: 'c5_blue_chairs' } }
  }
  // 同一段探索可在两次空档择一完成。晚去的玩家不回到前一例的检查前。
  if (id === 'c5_s3_number_2' && visited?.includes('c5_s3_between_hub')) return { ...step, next: 'c5_s3_between_hub' }
  if (visited?.includes('c5_s4_between_hub')) {
    if (id === 'c5_s4_map_2' || id === 'c5_s4_ai_2') return { ...step, next: 'c5_s4_between_hub' }
    if (id === 'c5_fruit_0') return { ...step, text: '叫到许师傅了。他拿出两只一模一样的片袋。你把水果贴递过去，让他挑一张。' }
    if (id === 'c5_fruit_4') return { ...step, next: 'c5_s4_acquire' }
  }
  if (id === 'c5_rib_0' && f.c5_chairs_moved) return { ...step, text: '顾老师一喊“吴师傅”，你刚搬来的椅子上就有人应声。大叔扶着椅背站起来，一只手捂着右边肋骨。' }
  if (id === 'c5_s5_0' && f.c5_chairs_moved) return { ...step, text: '11月14日下午。上回你和宁宁搬来的两把蓝椅子都坐满了。靠墙那位阿姨手里攥着两次检查的单子。' }
  if (id === 'c5_rib_read_1' && visited?.includes('c5_rib_slice')) return { ...step, text: '原来是上个月踩凳子换灯泡，摔的。……我刚都不敢给家里打电话，还以为是转移了。' }
  if (id === 'c5_rib_read_2' && visited?.includes('c5_rib_slice')) return { ...step, text: '那现在能打了吧？怎么，家里不让您换灯泡？' }
  if (id === 'c5_r17_note_0' && f.data_audit) return { ...step, text: '三年前会上说要查的质控盒，县院发来核查函了。那批片子的编号是 **R-17**。接收名单上，多了家你没听过的公司。' }
  if (id === 'c5_r17_call_0' && f.c3_han_met) return { ...step, text: '你拨给前年在超声科核对回收单的韩经理。他轻咳了一声。“小雷也在线。咱们仨一块儿说。”' }
  if (id === 'c5_r17_call_2' && f.c3_han_scope_recorded) return { ...step, text: '你还留着那张写了“仅核对”的单子吧？交给拾帧是我签的字。公司是我跟小雷合开的，最早说手里有片子的人，可是他。' }
  if (id === 'c5_s5_review_5' && !visited?.includes('c5_r17_hangup')) return { ...step, next: 'c5_s5_end' }
  if (id === 'c5_r17_update') {
    if (visited?.includes('c5_r17_trust_0')) return { ...step, next: 'c5_r17_reply_0' }
    if (visited?.includes('c5_r17_sales_0')) return { ...step, next: 'c5_r17_list_0' }
  }
  if (id === 'c5_epi_after_1' && visited?.includes('c5_r17_update')) return { ...step, next: 'c5_epi_after_5' }
  if (id === 'c5_s3_sms_0' && f.c2_terminal_sms_seen) return { ...step, text: '附件上雯雯的工作号，和当年你抄下来的号码一模一样。你拨了过去。' }
  if (id === 'c5_s3_sms_1' && f.c3_wen_copy_kept) return { ...step, text: '喂，听得见吗？是我发的。前年我让你留一联，就怕盒子拿走，连个回执都找不到。' }
  if (id === 'c5_heel_0' && f.c5_s1_hall_done) return { ...step, text: '走廊那阵熟悉的轮子声又来了。上回问路的姑娘把箱子放倒，让妈妈把脚搁在上面。' }
  if (id === 'c5_heel_1' && f.c5_s1_hall_done) return { ...step, text: '妈，就是这位师傅给我带的路。哎，您怎么又把鞋后跟踩平了？' }
  if (id === 'c5_s3_late_0' && f.c5_s3_ning_done) return { ...step, text: '看到没，那块布。自从我说了那句话，他每回考人之前，都得先把屏幕擦一遍。' }
  if (id === 'c5_s4_clinical_0' && f.c4_neck_followup) return { ...step, text: '许先生，县里单独转过来的左颈资料我看了。后来的随访还看得见那几处改变，今天就顺着这条往下查。' }
  if (id === 'c5_s4_father_0' && f.c4_father_transfer) return { ...step, text: '去年你们找到我爸的转诊存根，后来又联系上他一个老工友的家里人。那边往县院寄了封信。' }
  // Older local drafts could bring this cursor forward before the PET case.
  if (id === 'c5_s4_archive_after' && !f.c5_xu_exam_done) return { ...step, text: '回执收好了，许建平和你回候诊区。', next: 'c5_s4_hub' }
  if (id === 'c5_coach_after_1' && f.c5_qian_followed) return { ...step, next: 'c5_s5_dusk_0' }
  if (id === 'c5_s5_qian_1' && f.c5_qian_sorted) return { ...step, text: '联系上了！下周先去门诊。老伴一翻片袋就问我，你什么时候学会按年份理片子了？' }
  if (id === 'c5_s5_qian_2' && f.c5_qian_sorted && f.c5_qian_gift) return { ...step, text: '您没把功劳全揽了吧？' }
  if (id === 'c5_s5_qian_2' && !f.c5_qian_gift) return { ...step, text: '这回知道该找谁了。有事您再按单子上的号码联系。' }
  if (id === 'c5_s5_qian_3' && !f.c5_qian_gift) return { ...step, text: '好。我留了点菜种给你，托去市院的亲戚带一包给护士站。回县里找个旧饭盒种就行。' }
  if (id === 'c5_s5_qian_3') {
    const reply = f.c5_qian_sorted ? '我说，还有个帮手。' : '我说，还是你看得清。'
    const number = f.c5_contact_phone ? '她一搜“复查”，嘿，电话也存好了。' : f.c5_contact_tab ? '她一摸那个折角，电话就找着了。' : ''
    const bet = f.c5_seed_pot_ready ? '那小盆带回去，咱俩比比谁家先出苗。' : '哎，咱俩比比谁家先出苗？'
    return { ...step, text: reply + number + bet }
  }
  if (id === 'c5_epi_2' && f.c5_s4_map_done) return { ...step, text: '他朝宁宁扬了扬那张手绘路线图。“从左边过来，可近了。”' }
  if (id === 'c5_epi_3' && fatherReplyAvailable) return { ...step, text: '还有二十分钟。我把我爸的那份材料带来了。你能陪我看看吗？' }
  if (id === 'c5_epi_pause' && !fatherReplyAvailable) return { ...step, text: '你朝许建平摆摆手，回去找顾老师和宁宁道别。', choices: undefined, next: 'c5_epi_after_0' }
  if (id === 'c5_epi_5' && f.mystery_told) return { ...step, text: '你说的那张没名字的片子，我琢磨了好久。这张不用猜了。……底下还有封信。' }
  if (id === 'c5_epi_after_5' && !f.c5_qian_gift) return { ...step, text: '你把路线图拍给主任，收好观察本、书签和老周的便笺。临出门，又摸了摸侧兜里的饭盒。' }
  if (id === 'c5_epi_after_7' && f.c5_postcard_used && state.dlc?.ch5?.chapter?.visited.some(node => node.endsWith('_postcard_3'))) return { ...step, text: '明信片到了，邮票贴你签名上了。哎，明早还是小吴接班吧？' }
  if (id === 'c5_epi_after_11' && state.dlc?.ch5?.chapter?.visited.includes('c5_pro_student')) return { ...step, text: '学生搬椅子呢。听你的，今天没说“自己想”。我让他坐过来试试。哎，你也带人了吧？' }
  if (id === 'c5_epi_after_13' && f.c5_teach_angles) return { ...step, next: 'c5_epi_teach_talk' }
  if (id === 'c5_epi_after_13' && f.c5_teach_counts) return { ...step, next: 'c5_epi_teach_try' }
  if (id === 'c5_county_sow' && f.c5_seed_pot_ready && f.c5_qian_gift) return { ...step, text: '天还没亮，你把带回来的陶土盆摆上休息室窗台，垫好托盘，播下老钱留给科里的那包籽。他说得对，这回水没顺着窗台往下淌。' }
  if (id === 'c5_county_sow' && !f.c5_qian_gift) return { ...step, text: '宁宁托回县的同事带来老钱留在护士站的一小包菜种。趁着天还没亮，你找只旧饭盒扎了孔，把籽播在窗台上。' }
  if (id === 'c5_done' && !f.c5_seed_sown) return { ...step, bg: 'bg_ctcontrol_ready', image: '', closeup: false, text: '打卡机响了一声。你把旁边的椅子拉开，让新人坐下。' }
  // An old save can already be past the chair scene, before the original award.
  if (id === 'c5_done' && visited?.includes('c5_epi_after_12') && !state.badges.includes('c5_next_shift')) {
    step = { ...step, effect: { ...step.effect, badge: 'c5_next_shift' } }
  }
  if (['c5_county_sprout', 'c5_county_look_again', 'c5_done'].includes(id) && f.c5_seed_pot_ready && f.c5_qian_gift) return { ...step, image: 'cg_c5_seed_sprout_pot' }

  return step
}

installPetShopStories(steps, badges, portraits)

// 5×5 图集按行从零计数。只在辨认器材、看图或处理单据时出图，生活用品留在场景里。
function showProp(propIndex: number, imageLabel: string, ...ids: string[]) {
  for (const id of ids) {
    const step = steps['c5_' + id]
    if (!step || step.image || step.scan || step.tool) throw new Error('Invalid Chapter 5 prop target: ' + id)
    Object.assign(step, { image: 'item_c5_props', imageKind: 'object', propIndex, imageLabel })
  }
}
showProp(6, '¹⁸F-FDG 与屏蔽罐', 's1_order_1', 's1_order_2')
showProp(8, '核医学中心路线图', 's1_safety', 's4_map_0', 's4_map_1')
showProp(12, '老钱的联系单', 's2_contact')
showProp(16, '质控模体', 's3_4')
showProp(17, '核素发生器', 's3_number_2', 'heart_8')
showProp(18, '平行孔准直器', 's3_detector_0')


export const CH5: TrilogyChapter = {
  id: 'ch5', title: '微光', subtitle: '核医学篇 · 两周进修，五次跟班', icon: '✨', year: 2028,
  equipment: 'γ相机 / SPECT / PET/CT', background: 'bg_pet_center',
  shifts: [
    { id: 'c5_shift1', title: '第一班 · 赶不上钟', subtitle: '进修出发、交接与示踪剂订单', date: '2028年11月3日 · 晚班', start: 'c5_apply_0', checkinAt: 'c5_s1_0', background: 'bg_office_day' },
    { id: 'c5_shift2', title: '第二班 · 环上的一对', subtitle: '老钱的PET，符合探测与同次融合', date: '2028年11月5日 · 下午门诊', start: 'c5_s2_0', background: 'bg_pet_center_day_v2' },
    { id: 'c5_shift3', title: '第三班 · 你猜有几个', subtitle: '方姨的旧布鞋，SPECT/CT 里的两块探头', date: '2028年11月8日 · 下午跟班', start: 'c5_s3_0', background: 'cg_c5_spect_room' },
    { id: 'c5_shift4', title: '第四班 · 下次几点来', subtitle: '许建平的PET/CT，衰减校正与定量', date: '2028年11月11日 · 下午至傍晚', start: 'c5_s4_0', background: 'bg_pet_center_day_v2' },
    { id: 'c5_shift5', title: '第五班 · 数够了没有', subtitle: '心肌灌注、计数涨落与回县带教', date: '2028年11月14日 · 下午交接', start: 'c5_s5_0', background: 'bg_pet_center_day_v2' },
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
    daughter: { name: '拉着箱子的姑娘', color: '#fbbf24', sprite: portraits.daughter },
    mother: { name: '方姨', color: '#fda4af', sprite: portraits.mother },
    chen: { name: '陈伯', color: '#93c5fd', sprite: portraits.chen },
    wu: { name: '小吴', color: '#67e8f9', sprite: portraits.wu },
    lin: { name: '林姐', color: '#a7f3d0', sprite: portraits.lin },
    jun: { name: '小峻', color: '#93c5fd', sprite: portraits.jun },
    qin: { name: '秦姨', color: '#fdba74', sprite: portraits.qin },
    rib: { name: '吴叔', color: '#fcd34d', sprite: portraits.rib },
    coach: { name: '陈教练', color: '#7dd3fc', sprite: portraits.coach },
    trainee: { name: '新来的技师', color: '#99f6e4', sprite: portraits.trainee },
  },
  badges, legacyBadges, cards, book, quiz, adapt,
  shopItems: [

    { id: 'c5_postcard', name: '市院银杏明信片', price: 25, desc: '第二、三、五班的空档，写给老周，报一报食堂的价钱。', image: 'item_c5_postcard_v2', use: 'c5_postcard_used', lastShift: 4 },
    { id: 'c5_seed_pot', name: '育苗小盆', price: 45, desc: '收到老钱菜种后，最后一班可请他讲讲怎么用，带回县里种。', image: 'item_c5_seedpot_v2', use: 'c5_seed_pot_used', lastShift: 4 },
    ...petShopExtras,
  ],
  assets: [...new Set([
    'bg_retirement', 'bg_office', 'bg_office_day', 'bg_breakroom', 'ch2_bg_breakroom_day', 'bg_corridor', 'bg_pet_center', 'bg_pet_control', 'bg_pet_uptake', 'bg_pet_dorm', 'bg_ctcontrol_ready',
    ...Object.values(portraits), 'char_new_trainee', 'pet_lung', 'pet_fusion', 'pet_neck',
    'item_c5_props', 'cg_c5_spect_room', 'c5_spect_heel', 'c5_spect_ankle',
    'item_father_film', 'item_zhou_note', 'item_qian_seeds', 'item_pet_bookmark',
    'bg_pet_center_day_v2', 'bg_pet_control_day_v2', 'bg_pet_uptake_day_v2',
    'cg_c5_zhou_handoff_v2', 'cg_c5_record_confrontation_v2', 'cg_c5_father_letter_v2', 'cg_c5_training_notice_v3',
    'cg_c5_seed_sprout_plain', 'cg_c5_seed_sprout_pot',
    'item_c5_postcard_v2', 'item_c5_seedpot_v2',
    'ch2_pixel_char_m', 'ch2_pixel_char_f',
  ])],
}
