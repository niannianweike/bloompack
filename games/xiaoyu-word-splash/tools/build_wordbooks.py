#!/usr/bin/env python3
"""Build cleaned bilingual primary school wordbooks (PEP 8 vols + Join In 8 vols).

Outputs:
  - D:/aijiaoyu/xiaoyu-word-splash/data/words_pep.js
  - D:/aijiaoyu/xiaoyu-word-splash/data/words_joinin.js
  - D:/aijiaoyu/xiaoyu-word-splash/data/wordbooks.js
"""

from __future__ import annotations

import csv
import glob
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(r"D:\aijiaoyu\xiaoyu-word-splash")
PEP_DIR = Path(r"D:\aijiaoyu\600-对标库\教育产品\pep-primary-words")
JOININ_DIR = Path(r"D:\aijiaoyu\600-对标库\教育产品\joinin-primary-words")
WORDS_G3_PATH = ROOT / "data" / "words_g3.js"

SEMESTERS = [
    {"id": "g3s1", "label": "三年级上册", "short": "三上"},
    {"id": "g3s2", "label": "三年级下册", "short": "三下"},
    {"id": "g4s1", "label": "四年级上册", "short": "四上"},
    {"id": "g4s2", "label": "四年级下册", "short": "四下"},
    {"id": "g5s1", "label": "五年级上册", "short": "五上"},
    {"id": "g5s2", "label": "五年级下册", "short": "五下"},
    {"id": "g6s1", "label": "六年级上册", "short": "六上"},
    {"id": "g6s2", "label": "六年级下册", "short": "六下"},
]

THEME_PALETTE = [
    "#FF9F43",
    "#54A0FF",
    "#10AC84",
    "#FF6B6B",
    "#A55EEA",
    "#00D2D3",
    "#FF9FF3",
    "#F368E0",
]

BOSS_SKINS = ["boss_dj", "boss_octo", "boss_dino"]
BOSS_NAMES = {
    "boss_dj": "DJ 墨水大魔王",
    "boss_octo": "深海章鱼机甲王",
    "boss_dino": "积木暴龙霸王",
}

# PEP 4-6 单元主题配置
PEP_UNIT_META = {
    "g4s1-u1": ("教室新天地", "🏫", "教室守护徽章"),
    "g4s1-u2": ("魔法大书包", "🎒", "书包小达人"),
    "g4s1-u3": ("温馨小家屋", "🛋️", "家居整理师"),
    "g4s1-u4": ("家人与职业", "👨‍👩‍👧", "暖心小帮手"),
    "g4s2-u1": ("校园探索队", "🏫", "校园导航员"),
    "g4s2-u2": ("时间与天气", "☀️", "小小气象员"),
    "g4s2-u3": ("阳光小农场", "🥕", "农场小主人"),
    "g4s2-u4": ("百变小衣橱", "🧥", "穿搭小天才"),
    "g5s1-u1": ("性格万花筒", "🌟", "识人小眼睛"),
    "g5s1-u2": ("周末乐翻天", "📅", "时间小管家"),
    "g5s1-u3": ("美味能量站", "🍔", "健康美食家"),
    "g5s1-u4": ("才艺大舞台", "🎨", "才艺小明星"),
    "g5s1-u5": ("我的小房间", "🚲", "房间设计师"),
    "g5s1-u6": ("自然大冒险", "🏔️", "自然探险家"),
    "g5s2-u1": ("每日好习惯", "⏰", "自律小标兵"),
    "g5s2-u2": ("四季小岛游", "🏝️", "四季旅行家"),
    "g5s2-u3": ("月历与假日", "🌸", "月历收集者"),
    "g5s2-u4": ("节日嘉年华", "🎆", "节日欢呼王"),
    "g5s2-u5": ("萌宠成长记", "🐱", "暖心铲屎官"),
    "g5s2-u6": ("文明小规则", "📚", "规则小卫士"),
    "g6s1-u1": ("城市寻宝图", "🗺️", "街头指路王"),
    "g6s1-u2": ("海陆空出行", "🚅", "交通小专家"),
    "g6s1-u3": ("奇妙远行记", "🎬", "旅行策划师"),
    "g6s1-u4": ("月圆笔友信", "🥮", "书信传情使"),
    "g6s1-u5": ("梦想职业榜", "🧑‍✈️", "梦想领航员"),
    "g6s1-u6": ("情绪魔法瓶", "🫧", "情绪调解师"),
    "g6s2-u1": ("成长大比拼", "📏", "测量小能手"),
    "g6s2-u2": ("时光照相馆", "📷", "时光记录者"),
    "g6s2-u3": ("昨日故事会", "📖", "故事大王"),
    "g6s2-u4": ("野外露营地", "⛺", "露营先锋官"),
    "g6s2-u5": ("海滩趣味谈", "🏖️", "海滩小作家"),
    "g6s2-u6": ("毕业启航星", "🚀", "毕业启航星"),
}

# Join In 8 册 63 单元主题配置
JOININ_UNIT_META = {
    "ji-g3s1-u0": ("见面问好歌", "👋", "礼貌小天使"),
    "ji-g3s1-u1": ("趣味字母屋", "🍎", "字母探险家"),
    "ji-g3s1-u2": ("数字与文具", "🖍️", "数字小神童"),
    "ji-g3s1-u3": ("彩虹调色盘", "🦋", "调色小画家"),
    "ji-g3s1-u4": ("书包小文具", "✏️", "文具大管家"),
    "ji-g3s1-u5": ("快乐生日会", "🎂", "派对小主人"),
    "ji-g3s1-u6": ("课堂动起来", "🪑", "活力小班长"),
    "ji-g3s1-u7": ("拓展小乐园", "🎄", "节日小达人"),
    "ji-g3s2-u0": ("早安活力操", "💃", "元气小明星"),
    "ji-g3s2-u1": ("萌宠动物园", "🐘", "动物好朋友"),
    "ji-g3s2-u2": ("一周美食单", "🍗", "美食小主播"),
    "ji-g3s2-u3": ("四季小衣橱", "👗", "衣橱设计师"),
    "ji-g3s2-u4": ("心情与数字", "🔢", "心情小太阳"),
    "ji-g3s2-u5": ("早安好伙伴", "🥐", "早餐元气王"),
    "ji-g3s2-u6": ("身体动一动", "👂", "运动小健将"),
    "ji-g3s2-u7": ("音乐小剧场", "🤡", "剧场小演员"),
    "ji-g4s1-u0": ("骑车去上学", "🚲", "快乐小骑手"),
    "ji-g4s1-u1": ("月份与季节", "🍁", "四季小精灵"),
    "ji-g4s1-u2": ("趣味捉迷藏", "⚽", "捉迷藏冠军"),
    "ji-g4s1-u3": ("零花钱数数", "🪙", "算数小财神"),
    "ji-g4s1-u4": ("校园开放日", "💻", "校园导游员"),
    "ji-g4s1-u5": ("才艺挑战赛", "🏀", "挑战小勇士"),
    "ji-g4s1-u6": ("图形游乐场", "🎲", "几何小魔方"),
    "ji-g4s1-u7": ("童话舞台秀", "🎭", "童话小导演"),
    "ji-g4s2-u0": ("假期趣分享", "🧥", "分享小主播"),
    "ji-g4s2-u1": ("整点嘀嗒钟", "⏰", "守时小卫士"),
    "ji-g4s2-u2": ("蔬菜鲜果篮", "🍇", "营养小顾问"),
    "ji-g4s2-u3": ("非洲大草原", "🐊", "草原观察员"),
    "ji-g4s2-u4": ("小房间寻宝", "🪞", "寻宝小侦探"),
    "ji-g4s2-u5": ("宠物嘉年华", "🐶", "萌宠训练师"),
    "ji-g4s2-u6": ("梦幻海岛梦", "🛌", "美梦小精灵"),
    "ji-g5s1-u0": ("新学期起航", "🏖️", "假期记录官"),
    "ji-g5s1-u1": ("梦想家族树", "👨‍🍳", "家族小画师"),
    "ji-g5s1-u2": ("校园乐队秀", "🎸", "乐队小鼓手"),
    "ji-g5s1-u3": ("环澳耐力赛", "🚴", "运动小飞人"),
    "ji-g5s1-u4": ("漫画集换社", "✉️", "收藏小玩家"),
    "ji-g5s1-u5": ("花园小秘密", "🌸", "园丁小专家"),
    "ji-g5s1-u6": ("古堡幻梦游", "🏰", "古堡冒险王"),
    "ji-g5s1-u7": ("海边三幕剧", "🪣", "剧本小创客"),
    "ji-g5s2-u0": ("字母欢乐谷", "🔤", "字母拼写王"),
    "ji-g5s2-u1": ("复活节彩蛋", "🐰", "彩蛋猎人"),
    "ji-g5s2-u2": ("北极冰川行", "❄️", "极地探险队"),
    "ji-g5s2-u3": ("电影大百科", "🐼", "影迷小博士"),
    "ji-g5s2-u4": ("街区指路牌", "🚏", "街区向导官"),
    "ji-g5s2-u5": ("英雄城市行", "⛵", "城市守护星"),
    "ji-g5s2-u6": ("勇敢大闯关", "🧭", "无畏大冒险"),
    "ji-g5s2-u7": ("沙滩城堡秀", "🏖️", "城堡建筑师"),
    "ji-g6s1-u0": ("开学新计划", "🎬", "计划小管家"),
    "ji-g6s1-u1": ("多彩学科课", "🌍", "全科小学霸"),
    "ji-g6s1-u2": ("首都文化游", "🏛️", "文化小使者"),
    "ji-g6s1-u3": ("节日大聚会", "🌽", "聚会组织者"),
    "ji-g6s1-u4": ("急救安全营", "🩹", "安全小卫士"),
    "ji-g6s1-u5": ("保护珍稀兽", "🦏", "自然守护神"),
    "ji-g6s1-u6": ("梦想俱乐部", "📷", "社团人气王"),
    "ji-g6s1-u7": ("旅行应急包", "🏨", "应急小行家"),
    "ji-g6s2-u0": ("西部牛仔风", "🤠", "牛仔神射手"),
    "ji-g6s2-u1": ("澳洲奇趣录", "🦘", "澳洲探索家"),
    "ji-g6s2-u2": ("健康好体魄", "🍒", "健康小冠军"),
    "ji-g6s2-u3": ("奇幻冒险日记", "🪢", "日记小冒险"),
    "ji-g6s2-u4": ("勇敢成长季", "🎓", "自信小先锋"),
    "ji-g6s2-u5": ("书虫阅读夜", "📚", "阅读小书虫"),
    "ji-g6s2-u6": ("未来机器人", "🤖", "科创小发明"),
    "ji-g6s2-u7": ("苏格兰古堡", "🐠", "环球毕业星"),
}

# 高频多义词 & 原始词典错误词条精校词典（严格小学课标语义）
CURATED_ZH = {
    "a": "一个",
    "an": "一个",
    "am": "是",
    "is": "是",
    "are": "是",
    "i": "我",
    "you": "你；你们",
    "he": "他",
    "she": "她",
    "it": "它",
    "we": "我们",
    "they": "他们",
    "my": "我的",
    "your": "你的；你们的",
    "his": "他的",
    "her": "她的",
    "our": "我们的",
    "their": "他们的",
    "this": "这；这个",
    "that": "那；那个",
    "these": "这些",
    "those": "那些",
    "and": "和；与",
    "or": "或者；还是",
    "but": "但是",
    "not": "不；没有",
    "no": "不；没有",
    "yes": "是的",
    "ok": "好；行",
    "hi": "嗨；你好",
    "hello": "你好",
    "bye-bye": "再见",
    "goodbye": "再见",
    "mum": "妈妈",
    "mom": "妈妈",
    "dad": "爸爸",
    "aunt": "阿姨；姑姑",
    "auntie": "阿姨；姑姑",
    "uncle": "叔叔；伯伯",
    "cousin": "堂(表)兄弟姐妹",
    "grandad": "爷爷；外公",
    "grandma": "奶奶；外婆",
    "parents": "父母",
    "baby brother": "小弟弟",
    "arm": "手臂",
    "leg": "腿",
    "foot": "脚",
    "head": "头",
    "face": "脸",
    "ear": "耳朵",
    "eye": "眼睛",
    "hand": "手",
    "mouth": "嘴",
    "nose": "鼻子",
    "hair": "头发",
    "body": "身体",
    "red": "红色",
    "blue": "蓝色",
    "green": "绿色",
    "yellow": "黄色",
    "black": "黑色",
    "white": "白色",
    "brown": "棕色",
    "orange": "橙色；橙子",
    "pink": "粉色；粉红色",
    "purple": "紫色",
    "grey": "灰色",
    "gray": "灰色",
    "ruler": "尺子",
    "bag": "书包；袋子",
    "pen": "钢笔",
    "pencil": "铅笔",
    "pencil case": "铅笔盒",
    "pencil box": "铅笔盒",
    "eraser": "橡皮",
    "crayon": "蜡笔",
    "book": "书",
    "notebook": "笔记本",
    "maths book": "数学书",
    "school": "学校",
    "classroom": "教室",
    "blackboard": "黑板",
    "board": "木板；黑板",
    "desk": "书桌",
    "chair": "椅子",
    "teacher's desk": "讲台",
    "teacher's office": "教师办公室",
    "music class": "音乐课",
    "pe class": "体育课",
    "light": "灯；光；轻的",
    "fan": "风扇；迷",
    "key": "钥匙；关键",
    "candy": "糖果",
    "toy": "玩具",
    "wow": "哇；太棒了",
    "kid": "小孩",
    "children": "孩子们",
    "child": "孩子",
    "bear": "熊",
    "duck": "鸭子",
    "dog": "狗",
    "doggie": "小狗狗",
    "pig": "猪",
    "cat": "猫",
    "bird": "鸟",
    "mouse": "老鼠；鼠标",
    "mice": "老鼠(复数)",
    "fish": "鱼；钓鱼",
    "fly": "飞；放飞",
    "bat": "球拍；蝙蝠",
    "funny": "有趣的；滑稽的",
    "fine": "好的；晴朗的",
    "well": "好；健康",
    "kind": "和蔼的；种类",
    "cool": "凉爽的；酷的",
    "cold": "寒冷的；感冒",
    "hot": "热的；辣的",
    "warm": "温暖的",
    "watch": "手表；观看",
    "park": "公园；停放",
    "play": "玩耍；戏剧",
    "right": "右；正确的",
    "left": "左；离开(过去式)",
    "letter": "信；字母",
    "spring": "春天",
    "fall": "秋天；落下",
    "autumn": "秋天",
    "match": "比赛；匹配",
    "plant": "植物；种植",
    "train": "火车；训练",
    "coach": "教练",
    "store": "商店",
    "bookshop": "书店",
    "bookstore": "书店",
    "post office": "邮局",
    "trip": "旅行",
    "vacation": "假期",
    "alphabet": "字母表",
    "boss": "老板；首领",
    "shadow": "影子",
    "lower": "更低的；放下",
    "country": "国家；乡村",
    "countryside": "乡村；农村",
    "by": "乘；在……旁",
    "at": "在(某处/某时)",
    "on": "在……上",
    "in": "在……里",
    "for": "为了；给",
    "to": "向；到",
    "from": "来自；从",
    "with": "和……一起",
    "about": "关于；大约",
    "after": "在……之后",
    "before": "在……之前",
    "behind": "在……后面",
    "beside": "在……旁边",
    "near": "在……附近",
    "under": "在……下面",
    "front": "前面",
    "all": "全部；都",
    "both": "两者都",
    "more": "更多的",
    "most": "最多的",
    "few": "很少；几个",
    "only": "仅仅；只有",
    "also": "也；同样",
    "too": "也；太",
    "very": "非常",
    "really": "真的",
    "really?": "真的吗？",
    "so": "这么；所以",
    "just": "刚才；只是",
    "just a minute": "等一下",
    "at the moment": "此刻；现在",
    "hurry up": "赶快",
    "hurry up!": "快点！",
    "come on": "加油；快点",
    "all right": "好吧；行",
    "alright": "好吧；行",
    "of course": "当然",
    "a lot": "非常；许多",
    "help yourself": "请自便",
    "help!": "救命！帮忙！",
    "happy birthday!": "生日快乐！",
    "happy new year!": "新年快乐！",
    "hip, hip, hooray!": "好哇！太棒了！",
    "hooray": "好哇；万岁",
    "hands up!": "举起手来！",
    "well done!": "干得好！",
    "bless you!": "保佑你！(打喷嚏用语)",
    "be quiet.": "请安静。",
    "what time is it?": "现在几点了？",
    "so what?": "那又怎样？",
    "what's the matter?": "怎么啦？",
    "here we go!": "我们开始吧！",
    "i dare you ...": "我赌你不敢……",
    "not ... at all": "一点也不",
    "have ... class": "上课",
    "having ... class": "正在上课",
    "sing english songs": "唱英文歌",
    "play the pipa": "弹琵琶",
    "do kung fu": "练功夫",
    "kung fu": "功夫",
    "draw cartoons": "画漫画",
    "we will": "我们将要",
    "are not": "不是",
    "do not": "不；不要",
    "can't": "不能；不会",
    "can not": "不能；不会",
    "clean my room": "打扫我的房间",
    "take a dancing class": "上舞蹈课",
    "doing morning exercises": "正在做早操",
    "do morning exercises": "做早操",
    "eating lunch": "正在吃午饭",
    "reading a book": "正在看书",
    "listening to music": "正在听音乐",
    "keep your desk clean": "保持书桌整洁",
    "talk quietly": "小声说话",
    "went camping": "去野营了",
    "went fishing": "去钓鱼了",
    "do shopping": "购物；买东西",
    "go shopping": "去购物",
    "heeheehee": "嘻嘻嘻(笑声)",
    "atishoo": "阿嚏(打喷嚏声)",
    "croak": "呱呱叫(青蛙)",
    "abracadabra": "魔法咒语；变！",
    "puma ranch": "美洲狮牧场(地名)",
    "kung fu panda": "功夫熊猫(电影)",
    "south china tiger": "华南虎",
    "dunvegan castle": "邓韦根城堡(地名)",
    "l. a. lakers": "洛杉矶湖人队",
    "new south wales": "新南威尔士(地名)",
    "papa westray": "帕帕韦斯特雷(岛名)",
    "turpan": "吐鲁番",
    "edinburgh": "爱丁堡",
    "glasgow": "格拉斯哥",
    "canberra": "堪培拉",
    "california": "加利福尼亚",
    "hawaii": "夏威夷",
    "scotland": "苏格兰",
    "arctic": "北极；北极的",
    "australia": "澳大利亚",
    "australian": "澳大利亚的",
    "australia day": "澳大利亚日",
    "argentina": "阿根廷",
    "brazil": "巴西",
    "canada": "加拿大",
    "china": "中国",
    "chinese": "中国的；中文",
    "chinese leaves": "大白菜",
    "british": "英国的",
    "american": "美国的；美国人",
    "american football": "美式橄榄球",
    "french": "法语；法国的",
    "english": "英语；英国的",
    "the uk": "英国",
    "the great wall": "长城",
    "national day": "国庆节",
    "children's day": "儿童节",
    "mid-autumn festival": "中秋节",
    "thanksgiving": "感恩节",
    "christmas": "圣诞节",
    "father christmas": "圣诞老人",
    "easter": "复活节",
    "easter bunny": "复活节兔子",
    "art": "美术；艺术",
    "cm": "厘米",
    "centimetre": "厘米",
    "kilometre": "千米；公里",
    "kilogram": "千克；公斤",
    "cd": "光盘",
    "cd-rom": "只读光盘",
    "cd player": "CD 播放器",
    "dvd": "DVD 光盘",
    "pm": "下午",
    "er": "呃(思考声)",
    "ah": "啊",
    "hey": "嘿",
    "gun": "玩具枪；枪",
    "blood": "血；血液",
    "dead": "死去的；枯萎的",
    "drug": "药",
    "badly": "严重地；糟糕地",
    "horrible": "可怕的；讨厌的",
    "nonsense": "胡说；没道理",
    "cowboy": "牛仔",
    "pony": "小马",
    "blink": "眨眼",
    "blush": "脸红",
    "bow and arrow": "弓和箭",
    "blow a kiss": "飞吻",
    "corn-on-the-cob": "玉米棒",
    "cornflakes": "玉米片",
    "cycle helmet": "骑行头盔",
    "dotted line": "虚线",
    "cut out": "剪下；裁剪",
    "for now": "暂时；目前",
    "every now and then": "时不时；偶尔",
    "get along": "相处；进展",
    "cry out": "大喊",
    "call out": "大声叫出",
    "check out": "查看；核对",
    "come to a stop": "停下来",
    "be afraid of": "害怕",
    "go away": "走开",
    "put on": "穿上；戴上",
    "look up": "查阅；抬头看",
    "take photos": "拍照",
    "took pictures": "拍了照片",
    "see a film": "看电影",
    "take a trip": "去旅行",
    "take a deep breath": "深呼吸",
    "count to ten": "数到十",
    "get together": "聚在一起",
    "keep to the right": "靠右走",
    "go for a walk": "去散步",
    "go swimming": "去游泳",
    "go fishing": "去钓鱼",
    "wash my clothes": "洗衣服",
    "watch tv": "看电视",
    "do homework": "做作业",
    "eat breakfast": "吃早饭",
    "eat dinner": "吃晚饭",
    "play basketball": "打篮球",
    "play sports": "做运动",
    "water bottle": "水瓶",
    "head teacher": "校长；班主任",
    "police officer": "警察",
    "bus stop": "公交车站",
    "excuse me": "打扰一下",
    "family name": "姓氏",
    "opera house": "歌剧院",
    "sand castle": "沙堡",
    "alarm clock": "闹钟",
    "black rhino": "黑犀牛",
    "bookworm": "小书虫；书迷",
    "heroine": "女英雄",
    "hood": "兜帽；风帽",
    "cardboard": "硬纸板",
    "cassette": "盒式磁带",
    "autograph": "亲笔签名",
    "chewing gum": "口香糖",
    "darling": "亲爱的",
    "dining hall": "餐厅；食堂",
    "computer room": "计算机房",
    "art room": "美术室",
    "music room": "音乐室",
    "first floor": "一楼",
    "second floor": "二楼",
    "next to": "紧挨着；在……旁",
    "on foot": "步行",
    "ice cream": "冰淇淋",
    "green beans": "四季豆；青豆",
    "ping-pong": "乒乓球",
    "pen pal": "笔友",
    "good idea": "好主意",
    "has got": "有；拥有",
    "come in": "进来",
    "live": "居住；生活",
    "mine": "我的",
    "yours": "你的；你们的",
    "old": "老的；旧的",
    "young": "年轻的",
    "younger": "更年轻的；年纪较小的",
    "older": "更年长的；更旧的",
    "shy": "害羞的",
    "blind": "盲的；失明的",
    "club": "俱乐部；社团",
    "cola": "可乐",
    "chips": "薯条",
    "band": "乐队",
    "bar": "条；棒",
    "bank": "银行；河岸",
    "bell": "铃铛；钟声",
    "belt": "腰带",
    "blouse": "女式衬衫",
    "boot": "靴子",
    "blazer": "西装外套",
    "cardigan": "开襟毛衣",
    "chain": "链条",
    "chant": "歌谣；吟唱",
    "chimney": "烟囱",
    "church": "教堂",
    "college": "大学；学院",
    "competition": "比赛；竞赛",
    "confident": "自信的",
    "congratulations": "祝贺",
    "corn": "玉米",
    "culture": "文化",
    "curtain": "窗帘",
    "cyclist": "骑自行车的人",
    "danger": "危险",
    "dark": "黑暗的；深色的",
    "daughter": "女儿",
    "deep": "深的",
    "detective": "侦探",
    "dialogue": "对话",
    "diary": "日记",
    "dice": "骰子",
    "direction": "方向",
    "dirty": "脏的",
    "dish": "盘子；菜肴",
    "dollar": "美元",
    "doorbell": "门铃",
    "drama": "戏剧",
    "dream": "梦；梦想",
    "drop": "掉落；水滴",
    "dust": "灰尘",
    "earth": "地球；泥土",
    "email": "电子邮件",
    "end": "结束；末端",
    "enough": "足够的",
    "everybody": "每个人",
    "everyone": "每个人",
    "everywhere": "到处",
    "exercise": "锻炼；练习",
    "fact": "事实",
    "favourite": "最喜欢的",
    "ferry": "渡轮",
    "finally": "最后；终于",
    "fit": "健康的；适合",
    "flavour": "味道；风味",
    "flower": "花",
    "fool": "蠢人；愚弄",
    "forest": "森林",
    "fur": "毛皮",
    "garden": "花园",
    "gentleman": "绅士",
    "glad": "高兴的",
    "glass": "玻璃杯；眼镜",
    "gold": "金子；金色",
    "goldfish": "金鱼",
    "grade": "年级；成绩",
    "grass": "草；草地",
    "guide": "导游；向导",
    "gym": "体育馆",
    "habit": "习惯",
    "hard": "努力的；困难的",
    "hate": "讨厌",
    "health": "健康",
    "healthy": "健康的",
    "hiding": "躲藏",
    "history": "历史",
    "hotel": "旅馆；酒店",
    "idea": "主意；想法",
    "internet": "互联网",
    "island": "岛屿",
    "joy": "快乐；喜悦",
    "lady": "女士",
    "lake": "湖",
    "leaf": "树叶",
    "lesson": "课；功课",
    "magazine": "杂志",
    "man": "男人；人",
    "midnight": "午夜",
    "minute": "分钟",
    "mirror": "镜子",
    "moon": "月亮",
    "mooncake": "月饼",
    "mountain": "高山",
    "museum": "博物馆",
    "nature": "大自然",
    "noise": "噪音；响声",
    "nothing": "没有什么",
    "ocean": "海洋",
    "owl": "猫头鹰",
    "part": "部分",
    "photo": "照片",
    "pilot": "飞行员",
    "plan": "计划",
    "plaster": "创可贴",
    "poem": "诗歌",
    "postcard": "明信片",
    "puzzle": "谜题；拼图",
    "race": "赛跑；比赛",
    "river": "河流",
    "robot": "机器人",
    "romantic": "浪漫的",
    "rope": "绳子",
    "salad": "沙拉",
    "sandwich": "三明治",
    "science": "科学",
    "scientist": "科学家",
    "sea": "大海",
    "situation": "情况；形势",
    "slow": "慢的",
    "sofa": "沙发",
    "soon": "不久；很快",
    "special": "特别的",
    "star": "星星；明星",
    "sticker": "贴纸",
    "still": "仍然；安静的",
    "straight": "笔直地",
    "study": "书房；学习",
    "studies": "学习(三单)",
    "subway": "地铁",
    "supermarket": "超市",
    "tea": "茶",
    "till": "直到",
    "time": "时间",
    "umbrella": "雨伞",
    "university": "大学",
    "wardrobe": "衣柜",
    "weekend": "周末",
    "work": "工作",
    "year": "年",
    "zoo": "动物园",
    "everything": "每件事；一切",
    "rsvp": "请回复(邀请函)",
    "what is": "是什么",
    "is not": "不是",
    "wake up": "醒来；叫醒",
    "clean": "打扫；干净的",
    "hat": "帽子",
    "bedroom": "卧室",
    "find": "找到；发现",
    "twenty": "二十",
    "thirty": "三十",
    "forty": "四十",
    "fifty": "五十",
    "sixty": "六十",
    "seventy": "七十",
    "eighty": "八十",
    "ninety": "九十",
    "lunch": "午餐；午饭",
    "skirt": "短裙",
    "coat": "外套；大衣",
    "glove": "手套",
    "pretty": "漂亮的；相当",
    "cooking": "做饭；烹饪",
    "dear": "亲爱的",
    "send": "发送；寄",
    "between": "在……之间",
    "there": "那里",
    "boating": "划船",
    "picnic": "野餐",
    "best": "最好的",
    "august": "八月",
    "first": "第一",
    "second": "第二；秒",
    "third": "第三",
    "fourth": "第四",
    "fifth": "第五",
    "twentieth": "第二十",
    "thirtieth": "第三十",
    "climbing": "爬山；攀登",
    "jumping": "跳；跳跃",
    "sleeping": "睡觉",
    "canadian": "加拿大的；加拿大人",
    "street": "街道",
    "far": "远的",
    "taxi": "出租车",
    "sled": "雪橇",
    "tonight": "今晚",
    "amazing": "令人惊奇的",
    "stuck": "卡住的；困住的",
    "dinosaur": "恐龙",
    "had a cold": "感冒了",
    "faster": "更快的",
    "camp": "野营；露营",
    "could": "能；可以(过去式)",
    "x-ray": "X光；透视检查",
    "quarter": "一刻钟；四分之一",
    "neighbour": "邻居",
}

BANNED_ZH_WORDS = [
    "Google", "公司", "俚", "统治者", "武器", "啤酒", "丑女人", "黑人", "邪恶",
    "下流", "攻击性", "亲吻", "影子内阁", "魔兽", "毒品", "变体", "再结盟",
    "熟透了", "烧烂", "小学英文", "朗文", "少儿英语", "赌博", "gambling",
    "confrontation", "military", "卑鄙", "丧", "忧郁", "打成青肿", "屠",
    "妓", "色情", "暴力", "酒精", "香烟", "杀", "两性", "裁决", "摘棉机",
    "同胞", "威严", "equal", "上升运动", "有吸引力的事物", "落伍", "命令",
]

EMOJI_KEYWORDS = [
    (["ruler", "centimetre", "cm", "kilometre"], "📏"),
    (["pencil", "pen", "crayon", "draw", "paint", "art"], "✏️"),
    (["eraser", "rubber"], "🧽"),
    (["book", "notebook", "dictionary", "diary", "comic", "magazine", "read", "library", "bookworm", "bookstore", "bookshop"], "📖"),
    (["bag", "backpack", "pack"], "🎒"),
    (["school", "classroom", "blackboard", "desk", "chair", "class", "lesson", "homework", "teacher"], "🏫"),
    (["computer", "email", "internet", "cd", "dvd"], "💻"),
    (["music", "sing", "song", "band", "piano", "pipa", "guitar", "drum", "concert"], "🎵"),
    (["film", "cinema", "camera", "photo", "picture", "tv"], "🎬"),
    (["red"], "🟥"),
    (["blue"], "🟦"),
    (["green"], "🟩"),
    (["yellow", "gold"], "🟨"),
    (["black"], "⬛"),
    (["white"], "⬜"),
    (["brown"], "🟫"),
    (["orange"], "🟧"),
    (["pink", "purple", "colour", "colourful", "rainbow"], "🌈"),
    (["cat"], "🐱"),
    (["dog", "doggie"], "🐶"),
    (["duck"], "🦆"),
    (["pig"], "🐷"),
    (["bear"], "🐻"),
    (["panda"], "🐼"),
    (["tiger"], "🐯"),
    (["elephant"], "🐘"),
    (["monkey"], "🐒"),
    (["bird", "budgie", "owl"], "🐦"),
    (["fish", "goldfish", "sea", "ocean"], "🐟"),
    (["horse", "pony"], "🐴"),
    (["cow"], "🐮"),
    (["sheep"], "🐑"),
    (["hen", "chicken"], "🐔"),
    (["crocodile"], "🐊"),
    (["butterfly"], "🦋"),
    (["bee"], "🐝"),
    (["mouse", "mice"], "🐭"),
    (["rabbit", "bunny"], "🐰"),
    (["rhino"], "🦏"),
    (["zoo", "animal"], "🦁"),
    (["apple"], "🍎"),
    (["banana"], "🍌"),
    (["pear"], "🍐"),
    (["grape"], "🍇"),
    (["watermelon"], "🍉"),
    (["strawberry", "cherry"], "🍓"),
    (["tomato"], "🍅"),
    (["potato"], "🥔"),
    (["carrot"], "🥕"),
    (["corn", "vegetable", "salad", "celery", "cucumber", "leaves"], "🥗"),
    (["bread", "sandwich", "hamburger", "cake", "mooncake"], "🍔"),
    (["ice cream"], "🍨"),
    (["candy", "chocolate", "sweet", "sugar"], "🍬"),
    (["milk", "juice", "tea", "cola", "water", "drink", "coffee"], "🧃"),
    (["egg", "breakfast", "lunch", "dinner", "eat", "food", "chips"], "🍽️"),
    (["sun", "sunny", "hot", "warm", "summer"], "☀️"),
    (["rain", "umbrella", "wet"], "☔"),
    (["snow", "winter", "ice", "cold", "arctic"], "❄️"),
    (["wind", "windy", "cool", "autumn", "fall", "leaf"], "🍁"),
    (["cloud", "cloudy", "sky", "air"], "☁️"),
    (["spring", "flower", "garden", "tree", "forest", "plant", "grass"], "🌸"),
    (["moon", "night", "midnight"], "🌙"),
    (["star"], "⭐"),
    (["mountain", "hill", "camp", "camping", "tent"], "⛺"),
    (["river", "lake", "island", "beach", "sand"], "🏝️"),
    (["bus", "bus stop"], "🚌"),
    (["car", "taxi", "drive"], "🚗"),
    (["bike", "bicycle", "cyclist"], "🚲"),
    (["train", "subway"], "🚆"),
    (["plane", "fly", "pilot", "airport"], "✈️"),
    (["ship", "boat", "ferry"], "⛵"),
    (["walk", "foot", "run", "race", "go"], "🏃"),
    (["basketball", "football", "ball", "sport", "ping-pong", "badminton", "swim"], "⚽"),
    (["shirt", "blouse", "coat", "jacket", "sweater", "cardigan", "blazer"], "👕"),
    (["dress", "skirt"], "👗"),
    (["shoe", "sock", "boot", "shorts", "jeans", "trousers", "pants"], "👟"),
    (["hat", "cap", "helmet", "hood"], "🧢"),
    (["glove", "scarf", "belt"], "🧣"),
    (["clock", "time", "minute", "o'clock", "watch", "alarm"], "⏰"),
    (["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "weekend", "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "year", "day"], "📅"),
    (["birthday", "party", "christmas", "easter", "festival", "holiday", "celebrate"], "🎉"),
    (["face", "eye", "ear", "nose", "mouth", "head", "hand", "arm", "leg", "hair", "body"], "😊"),
    (["mum", "mom", "dad", "father", "mother", "family", "brother", "sister", "cousin", "uncle", "aunt", "grandma", "grandad", "baby", "parents", "kid", "child"], "👨‍👩‍👧"),
    (["doctor", "hospital", "nurse", "bandage", "plaster", "hurt"], "🩺"),
    (["police", "officer"], "👮"),
    (["cook", "kitchen", "fridge"], "🍳"),
    (["bed", "bedroom", "sleep", "asleep", "dream", "sofa", "table", "bathroom", "mirror", "wardrobe"], "🛋️"),
    (["castle", "building", "museum", "hotel", "church", "university", "supermarket", "store"], "🏰"),
    (["china", "uk", "usa", "canada", "australia", "scotland", "map", "country", "city", "capital"], "🌍"),
    (["happy", "glad", "joy", "laugh", "funny", "smile", "hooray"], "😄"),
    (["sad", "cry", "angry", "afraid", "worried"], "😯"),
    (["robot", "science", "scientist"], "🤖"),
    (["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred"], "🔢"),
    (["first", "second", "third", "fourth", "fifth"], "🏅"),
]


def load_words_g3() -> list[dict]:
    """Load existing curated words_g3.js via Node to preserve exact structure and IDs."""
    js_url = WORDS_G3_PATH.as_uri()
    script = f"import('{js_url}').then(m => console.log(JSON.stringify(m.UNITS)));"
    res = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(res.stdout)


def clean_phonetic(raw: str) -> str:
    s = str(raw or "").strip()
    if not s:
        return ""
    s = s.strip("[]/ ")
    if ";" in s:
        s = s.split(";")[0].strip()
    if "," in s:
        s = s.split(",")[0].strip()
    s = s.strip("[]/ ")
    return f"/{s}/" if s else ""


def clean_zh(en: str, raw_zh: str) -> str:
    key = en.strip().lower()
    if key in CURATED_ZH:
        return CURATED_ZH[key]

    s = str(raw_zh or "").replace("\r", "\n").strip()
    if not s or s in ("无", "none", "None"):
        return en

    # 切分逐行并过滤掉明显的百科长句/网络释义/俚语标签
    parts: list[str] = []
    for line in s.split("\n"):
        line = line.strip()
        if not line:
            continue
        # 去掉词性前缀如 n. vt. vi. adj. adv. prep. conj. pron. num. int. na. un. abbr. art. v. vbl.
        pos_re = r"^(?:n|vt|vi|vbl|v|adj|adv|prep|conj|pron|num|int|na|un|abbr|art|aux|det|s|r|a)\.\s*"
        line = re.sub(pos_re, "", line, flags=re.I)
        # 去掉 [...] 和 (...) 和 〈...〉 与 <...> 注释
        line = re.sub(r"\[[^\]]*\]", "", line)
        line = re.sub(r"（[^）]*）", "", line)
        line = re.sub(r"\([^)]*\)", "", line)
        line = re.sub(r"〈[^〉]*〉|<[^>]*>", "", line)
        # 去掉“等于...”后缀
        line = re.sub(r"（?等于[^；;，,]+", "", line)
        for seg in re.split(r"[；;]+", line):
            seg = re.sub(pos_re, "", seg.strip()).strip(" ；;，,、。:")
            if not seg:
                continue
            if any(b.lower() in seg.lower() for b in BANNED_ZH_WORDS):
                continue
            # 过滤纯英文说明或超长句子
            if len(seg) > 14 and ("。" in seg or "的" in seg and len(seg) > 16):
                continue
            if re.fullmatch(r"[A-Za-z0-9\s\-'.,]+", seg):
                continue
            # 逗号切分过长条目取前 1-2 短义
            sub_segs = [re.sub(pos_re, "", x.strip()).strip() for x in re.split(r"[，,]", seg) if x.strip()]
            for ss in sub_segs:
                if ss and ss not in parts and not any(b.lower() in ss.lower() for b in BANNED_ZH_WORDS):
                    parts.append(ss)
            if len(parts) >= 2:
                break
        if len(parts) >= 2:
            break

    if not parts:
        # 宽松兜底：取第一行前 10 字中文字段
        m = re.findall(r"[\u4e00-\u9fff]+", s)
        if m:
            return "；".join(m[:2])[:12]
        return en

    res = "；".join(parts[:2])
    if len(res) > 14 and len(parts) >= 2:
        res = parts[0]
    if len(res) > 16:
        res = res[:14]
    return res


def split_single_word_syllables(word: str) -> list[str]:
    clean = re.sub(r"[^a-zA-Z]", "", word)
    if not clean:
        return [word] if word else []
    if len(clean) <= 2:
        return [word]
    if len(clean) == 3:
        return [word[:1], word[1:]]

    vowels = set("aeiouyAEIOUY")
    breaks: list[int] = []
    for i in range(1, len(clean) - 1):
        prev_v = clean[i - 1] in vowels
        curr_v = clean[i] in vowels
        next_v = clean[i + 1] in vowels
        if prev_v and not curr_v and next_v:
            breaks.append(i)
        elif not prev_v and not curr_v and i >= 2 and clean[i - 2] in vowels:
            breaks.append(i + 1)

    valid = sorted({b for b in breaks if 2 <= b <= len(clean) - 2})
    chunks: list[str] = []
    if len(valid) >= 2 and len(clean) >= 6:
        b1 = valid[0]
        b2 = next((b for b in valid if b - b1 >= 2), valid[-1])
        if b2 > b1:
            chunks = [clean[:b1], clean[b1:b2], clean[b2:]]
        else:
            chunks = [clean[:b1], clean[b1:]]
    elif valid:
        mid_target = len(clean) // 2
        best = min(valid, key=lambda b: abs(b - mid_target))
        if len(clean) >= 7:
            t1 = max(2, len(clean) // 3)
            t2 = min(len(clean) - 2, (len(clean) * 2) // 3)
            if t2 > t1:
                chunks = [clean[:t1], clean[t1:t2], clean[t2:]]
        if not chunks:
            chunks = [clean[:best], clean[best:]]
    elif len(clean) >= 7:
        t1 = len(clean) // 3
        t2 = (len(clean) * 2) // 3
        chunks = [clean[:t1], clean[t1:t2], clean[t2:]]
    else:
        mid = (len(clean) + 1) // 2
        chunks = [clean[:mid], clean[mid:]]

    chunks = [c for c in chunks if c]
    if "".join(chunks) != clean or len(chunks) < 2:
        mid = (len(clean) + 1) // 2
        return [c for c in [clean[:mid], clean[mid:]] if c]

    # 如果原词与 clean 完全一致直接返回；若含连字符/撇号则做简单整词回退保证合并一致
    if clean == word:
        return chunks
    return [word]


def split_syllables(en: str) -> list[str]:
    tokens = [t for t in re.split(r"\s+", en.strip()) if t]
    if len(tokens) > 1:
        res: list[str] = []
        for t in tokens:
            if t == "...":
                continue
            if len(t) <= 3:
                res.append(t)
            else:
                res.extend(split_single_word_syllables(t))
        return res if res else [en]
    return split_single_word_syllables(tokens[0]) if tokens else [en]


def infer_tricky(en: str) -> str:
    clean = re.sub(r"[^a-zA-Z]", "", en)
    if not clean:
        return en[:1]
    m = re.search(
        r"(tion|sion|igh|ear|air|oor|our|oo|ee|ea|ai|ay|oa|ow|ou|oi|oy|au|aw|ch|sh|th|ph|wh|ck|qu|ng|[aeiou]{2}|[aeiou])",
        clean,
        flags=re.I,
    )
    if m:
        return m.group(0)
    if len(clean) >= 3:
        return clean[1:3]
    return clean[:1]


def infer_emoji(en: str, fallback: str = "✨") -> str:
    low = en.strip().lower()
    words = set(re.findall(r"[a-z]+", low))
    for keys, ico in EMOJI_KEYWORDS:
        for k in keys:
            if " " in k:
                if k in low:
                    return ico
            elif k in words:
                return ico
    return fallback


def slugify_id(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.strip().lower()).strip("-")
    return s or "word"


def build_pep_units(g3_units: list[dict]) -> list[dict]:
    units: list[dict] = []
    # 1. 保留 words_g3.js 的全部三上/三下 8 单元 135 词
    for u in g3_units:
        copied = dict(u)
        copied["edition"] = "pep"
        copied["words"] = [dict(w) for w in u["words"]]
        units.append(copied)

    # 2. 清洗 4-6 年级 6 册 32 单元
    sem_files = [
        ("g4s1", "四年级上册", "pep-primary-g4-s1.json"),
        ("g4s2", "四年级下册", "pep-primary-g4-s2.json"),
        ("g5s1", "五年级上册", "pep-primary-g5-s1.json"),
        ("g5s2", "五年级下册", "pep-primary-g5-s2.json"),
        ("g6s1", "六年级上册", "pep-primary-g6-s1.json"),
        ("g6s2", "六年级下册", "pep-primary-g6-s2.json"),
    ]
    global_idx = len(units)
    for sem_id, sem_label, fname in sem_files:
        data = json.loads((PEP_DIR / fname).read_text(encoding="utf-8"))
        for u_idx, raw_u in enumerate(data["units"]):
            uid = f"{sem_id}-{raw_u['id']}"
            title, icon, sticker_name = PEP_UNIT_META[uid]
            boss_skin = BOSS_SKINS[global_idx % len(BOSS_SKINS)]
            color = THEME_PALETTE[global_idx % len(THEME_PALETTE)]
            unit_num = raw_u["id"].upper().replace("U", "Unit ")

            words_out: list[dict] = []
            seen_ids: set[str] = set()
            for w_idx, raw_w in enumerate(raw_u["words"]):
                en = str(raw_w["en"]).strip()
                zh = clean_zh(en, raw_w.get("zh", ""))
                phonetic = clean_phonetic(raw_w.get("phonetic", ""))
                base_wid = f"{uid}-{slugify_id(en)}"
                wid = base_wid
                if wid in seen_ids:
                    wid = f"{base_wid}-{w_idx}"
                seen_ids.add(wid)
                words_out.append(
                    {
                        "id": wid,
                        "unitId": uid,
                        "en": en,
                        "zh": zh,
                        "phonetic": phonetic,
                        "emoji": infer_emoji(en, icon),
                        "syllables": split_syllables(en),
                        "tricky": infer_tricky(en),
                    }
                )

            units.append(
                {
                    "id": uid,
                    "edition": "pep",
                    "grade": sem_id,
                    "gradeLabel": sem_label,
                    "unitLabel": unit_num,
                    "title": title,
                    "icon": icon,
                    "themeColor": color,
                    "bossSkin": boss_skin,
                    "bossName": BOSS_NAMES[boss_skin],
                    "sticker": {
                        "id": f"st-{uid}",
                        "name": sticker_name,
                        "icon": icon,
                        "desc": f"攻克 {sem_label} {unit_num}《{title}》解锁",
                    },
                    "words": words_out,
                }
            )
            global_idx += 1

    return units


def build_joinin_units() -> list[dict]:
    book_files = [
        ("g3s1", "三年级上册", "JOIN版剑桥小学英语三年级上册"),
        ("g3s2", "三年级下册", "JOIN版剑桥小学英语三年级下册"),
        ("g4s1", "四年级上册", "JOIN版剑桥小学英语四年级上册"),
        ("g4s2", "四年级下册", "JOIN版剑桥小学英语四年级下册"),
        ("g5s1", "五年级上册", "JOIN版剑桥小学英语五年级上册"),
        ("g5s2", "五年级下册", "JOIN版剑桥小学英语五年级下册"),
        ("g6s1", "六年级上册", "JOIN版剑桥小学英语六年级上册"),
        ("g6s2", "六年级下册", "JOIN版剑桥小学英语六年级下册"),
    ]

    units: list[dict] = []
    global_idx = 0

    for sem_id, sem_label, stem in book_files:
        txt_lines = (JOININ_DIR / "list" / f"{stem}.txt").read_text(encoding="utf-8").splitlines()
        js_data = json.loads((JOININ_DIR / "json" / f"{stem}.json").read_text(encoding="utf-8"))
        js_map = {str(item.get("单词", "")).strip().lower(): item for item in js_data}

        csv_map: dict[str, str] = {}
        with open(JOININ_DIR / "translation" / f"{stem}.csv", encoding="utf-8") as cf:
            for row in csv.reader(cf):
                if row:
                    csv_map[row[0].strip().lower()] = row[1].strip() if len(row) > 1 else ""

        grouped: list[tuple[str, list[str]]] = []
        cur_header: str | None = None
        cur_words: list[str] = []
        for raw_line in txt_lines:
            s = raw_line.strip()
            if not s:
                continue
            if s.startswith("#"):
                if cur_header is not None:
                    grouped.append((cur_header, cur_words))
                cur_header = s[1:].strip()
                cur_words = []
            else:
                if cur_header is None:
                    cur_header = "Unit 1"
                cur_words.append(s)
        if cur_header is not None:
            grouped.append((cur_header, cur_words))

        for u_idx, (raw_header, word_list) in enumerate(grouped):
            uid = f"ji-{sem_id}-u{u_idx}"
            title, icon, sticker_name = JOININ_UNIT_META[uid]
            boss_skin = BOSS_SKINS[global_idx % len(BOSS_SKINS)]
            color = THEME_PALETTE[global_idx % len(THEME_PALETTE)]

            if "starter" in raw_header.lower():
                unit_label = "Starter"
            elif "supplementary" in raw_header.lower():
                unit_label = "拓展篇"
            else:
                unit_label = raw_header

            words_out: list[dict] = []
            seen_ids: set[str] = set()
            for w_idx, en in enumerate(word_list):
                k = en.strip().lower()
                info = js_map.get(k) or {}
                raw_zh = str(info.get("释义(中文)") or csv_map.get(k, "") or "").strip()
                raw_ph = str(info.get("美音") or info.get("英音") or "").strip()
                zh = clean_zh(en, raw_zh)
                phonetic = clean_phonetic(raw_ph)
                base_wid = f"{uid}-{slugify_id(en)}"
                wid = base_wid
                if wid in seen_ids:
                    wid = f"{base_wid}-{w_idx}"
                seen_ids.add(wid)
                words_out.append(
                    {
                        "id": wid,
                        "unitId": uid,
                        "en": en,
                        "zh": zh,
                        "phonetic": phonetic,
                        "emoji": infer_emoji(en, icon),
                        "syllables": split_syllables(en),
                        "tricky": infer_tricky(en),
                    }
                )

            units.append(
                {
                    "id": uid,
                    "edition": "joinin",
                    "grade": sem_id,
                    "gradeLabel": sem_label,
                    "unitLabel": unit_label,
                    "title": title,
                    "icon": icon,
                    "themeColor": color,
                    "bossSkin": boss_skin,
                    "bossName": BOSS_NAMES[boss_skin],
                    "sticker": {
                        "id": f"st-{uid}",
                        "name": sticker_name,
                        "icon": icon,
                        "desc": f"攻克 Join In {sem_label} {unit_label}《{title}》解锁",
                    },
                    "words": words_out,
                }
            )
            global_idx += 1

    return units


CONFUSABLE_CLUSTERS = [
    ["red", "bed", "head", "bread", "read"],
    ["pen", "ten", "hen", "men", "open"],
    ["bag", "big", "pig", "dig", "leg"],
    ["cat", "cap", "hat", "fat", "mat", "rat", "bat"],
    ["book", "look", "cook", "foot", "good", "food"],
    ["ear", "bear", "pear", "near", "hear", "wear", "year", "dear"],
    ["eye", "bye", "my", "fly", "shy", "sky"],
    ["nose", "rose", "close", "those", "whose"],
    ["hand", "band", "land", "sand", "stand", "and"],
    ["face", "race", "place", "space", "cake"],
    ["rice", "nice", "ice", "mice", "dice"],
    ["bike", "like", "hike", "kite", "white", "write"],
    ["duck", "luck", "truck", "clock", "sock", "black", "back"],
    ["tree", "three", "green", "sheep", "sleep", "sweet", "street"],
    ["boat", "coat", "goat", "road"],
    ["car", "card", "park", "dark", "star", "far", "arm", "farm"],
    ["tall", "ball", "wall", "hall", "small", "fall", "call", "all"],
    ["sun", "fun", "run", "gun", "mum", "one"],
    ["hot", "not", "dog", "box", "fox", "lot"],
    ["cold", "old", "gold", "hold", "told"],
    ["cool", "pool", "school", "fool", "tool"],
    ["fish", "dish", "wish", "wash"],
    ["ship", "shop", "shoe", "short", "shirt", "skirt"],
    ["chair", "hair", "fair", "pair", "stair"],
    ["day", "may", "way", "say", "play", "stay", "today"],
    ["night", "light", "right", "bright", "eight"],
    ["rain", "train", "pain", "paint", "wait"],
    ["snow", "slow", "show", "know", "window", "yellow", "shadow"],
    ["cow", "how", "now", "brown", "down", "town"],
    ["house", "mouse", "mouth", "month", "south"],
    ["thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"],
    ["thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "twenty"],
    ["tuesday", "thursday", "sunday", "monday", "friday", "saturday", "wednesday"],
    ["january", "february", "june", "july", "april", "august"],
    ["younger", "older", "taller", "shorter", "longer", "thinner", "heavier", "bigger", "smaller", "stronger", "smarter", "lower", "faster", "better"],
    ["uncle", "aunt", "auntie", "cousin", "grandma", "grandad"],
    ["kitchen", "chicken", "children"],
    ["work", "walk", "word", "world", "warm"],
    ["quiet", "quite", "quick"],
    ["letter", "better", "later", "water"],
    ["weather", "sweater", "father", "mother", "brother", "together"],
    ["plane", "plant", "plan", "plate", "play"],
    ["glass", "class", "grass", "pass"],
    ["clean", "clear", "clever"],
    ["wear", "where", "there", "here"],
    ["live", "like", "love", "life", "left"],
    ["study", "sunny", "funny", "bunny", "cloudy", "windy", "rainy", "snowy"],
    ["diary", "dictionary", "dirty"],
    ["cinema", "camera"],
    ["habit", "rabbit"],
    ["hero", "heroine"],
    ["desert", "dessert"],
    ["dairy", "diary"],
]


def audit_units(label: str, units: list[dict]) -> list[str]:
    issues: list[str] = []
    seen_unit_ids: set[str] = set()
    seen_word_ids: set[str] = set()
    for u in units:
        if u["id"] in seen_unit_ids:
            issues.append(f"[{label}] duplicate unit id: {u['id']}")
        seen_unit_ids.add(u["id"])
        for w in u["words"]:
            if w["id"] in seen_word_ids:
                issues.append(f"[{label}] duplicate word id: {w['id']}")
            seen_word_ids.add(w["id"])
            en = w["en"].strip()
            zh = w["zh"].strip()
            if not en:
                issues.append(f"[{label}] empty en in {u['id']}")
            if not zh or zh in ("无", "none", "None"):
                issues.append(f"[{label}] bad zh for {en}: {zh!r}")
            for b in BANNED_ZH_WORDS:
                if b.lower() in zh.lower():
                    issues.append(f"[{label}] banned token {b!r} in {en} -> {zh!r}")
            if len(zh) > 16:
                issues.append(f"[{label}] zh too long ({len(zh)}): {en} -> {zh!r}")
    return issues


def main() -> None:
    g3_units = load_words_g3()
    pep_units = build_pep_units(g3_units)
    joinin_units = build_joinin_units()

    issues = audit_units("PEP", pep_units) + audit_units("JOININ", joinin_units)
    if issues:
        print(f"AUDIT FOUND {len(issues)} ISSUES:")
        for line in issues[:50]:
            print(" ", line)
        raise SystemExit(1)

    pep_header = (
        "// 人教版 PEP 小学英语 3–6 年级全 8 册清洗词库（40 单元 851 词）\n"
        "// 由 tools/build_wordbooks.py 自动生成，三上/三下保留原 words_g3.js 精洗条目与 ID\n\n"
        f"export const PEP_UNITS = {json.dumps(pep_units, ensure_ascii=False, indent=2)};\n"
    )
    (ROOT / "data" / "words_pep.js").write_text(pep_header, encoding="utf-8")

    ji_header = (
        "// 外研社剑桥小学英语 Join In 3–6 年级全 8 册清洗词库（63 单元 1,456 词）\n"
        "// 由 tools/build_wordbooks.py 从 GitHub MIT 双源自动清洗生成\n\n"
        f"export const JOININ_UNITS = {json.dumps(joinin_units, ensure_ascii=False, indent=2)};\n"
    )
    (ROOT / "data" / "words_joinin.js").write_text(ji_header, encoding="utf-8")

    wordbooks_code = f"""// 双教材词库总注册表：人教 PEP（襄阳/通用 8 册） + 剑桥 Join In（武汉专版 8 册）
import {{ PEP_UNITS }} from './words_pep.js';
import {{ JOININ_UNITS }} from './words_joinin.js';

export const EDITIONS = [
  {{
    id: 'pep',
    name: '人教 PEP',
    regionTag: '襄阳 / 湖北通用',
    desc: '三年级起点 · 3–6年级全8册 (851词)',
    shortLabel: '人教 PEP（襄阳/通用）',
  }},
  {{
    id: 'joinin',
    name: '剑桥 Join In',
    regionTag: '武汉专版',
    desc: '外研社剑桥版 · 3–6年级全8册 (1456词)',
    shortLabel: '剑桥 Join In（武汉）',
  }},
];

export const SEMESTERS = {json.dumps(SEMESTERS, ensure_ascii=False, indent=2)};

export const SEMESTER_SHORT_LABELS = Object.fromEntries(
  SEMESTERS.map((s) => [s.id, s.short])
);

export const CLIMB_TIERS = SEMESTERS.map((s, idx) => ({{
  tier: idx,
  semester: s.id,
  label: s.label,
  short: s.short,
  title: `第 ${{idx + 1}} 阶 · ${{s.label}}`,
  modeHint:
    idx <= 1
      ? '听音选词为主 · 夯实核心基础'
      : idx <= 3
        ? '选词 + 自然拼读 · 强化易混分辨'
        : idx <= 5
          ? '精英盲听 + 拼读 + 拼写进阶'
          : '全题型混合突击 + 高阶易混大挑战',
}}));

export const CONFUSABLE_CLUSTERS = {json.dumps(CONFUSABLE_CLUSTERS, ensure_ascii=False, indent=2)};

export {{ PEP_UNITS, JOININ_UNITS }};
export const UNITS = PEP_UNITS;
export const ALL_UNITS = [...PEP_UNITS, ...JOININ_UNITS];
export const ALL_WORDS = ALL_UNITS.flatMap((unit) => unit.words);

export const UNIT_MAP = new Map(ALL_UNITS.map((unit) => [unit.id, unit]));
export const WORD_MAP = new Map(ALL_WORDS.map((word) => [word.id, word]));

export function getEditionMeta(edition) {{
  return EDITIONS.find((e) => e.id === edition) || EDITIONS[0];
}}

export function getEditionUnits(edition = 'pep') {{
  return edition === 'joinin' ? JOININ_UNITS : PEP_UNITS;
}}

export function getEditionWords(edition = 'pep') {{
  return getEditionUnits(edition).flatMap((u) => u.words);
}}

export function getUnitById(unitId) {{
  return UNIT_MAP.get(unitId) || null;
}}

export function getWordById(wordId) {{
  return WORD_MAP.get(wordId) || null;
}}

export const PRAISE_LINES = [
  '太棒啦，一发入魂！',
  '这都能秒答，你明明早就记住啦！',
  '彩墨泡泡炸开啦，小射手真厉害！',
  '耳朵真灵，一听就打中了！',
  '完美连击！小鱼老师给你点大大的赞！',
  '哇塞，这拼读功力又涨了一大截！',
  '准得像小神枪手，继续冲呀！',
  '墨水小怪都看呆啦，太强了吧！',
  '今天的状态像小太阳一样发光！',
  '这么难的词也被你轻松拿下啦！',
  '节奏感超好，单词小宇宙爆发啦！',
  '叮咚！又收服一个单词小精灵！',
];

export const ENCOURAGE_LINES = [
  '差一点点就打中啦，再听一遍小喇叭！',
  '没关系呀，刚才那发水花在帮你记住它呢！',
  '别着急，看看亮起来的小字母提示吧！',
  '小鱼老师陪着你，再来一发试试看！',
  '记住这个小机关，下一发一定能稳稳命中！',
  '很棒的尝试！多听一次发音就更熟啦！',
  '错一次没关系，它马上就会变成你的老朋友！',
  '深呼吸，瞄准亮晶晶的音节泡泡再打一次！',
];

export const BOSS_LINES = {{
  intro: [
    '嘿嘿，我是懒洋洋墨水怪！敢来用彩墨水枪叫醒我吗？',
    '想拿走单元贴纸？先接住我的英语单词大考验吧！',
    '哇哈哈，我把这些单词藏进彩墨泡泡里啦，快来找找看！',
  ],
  deflate: [
    '哎哟！被你的彩墨水花打中了，好痒好舒服……',
    '哇啊！你竟然连这题都会，我的墨水盾牌漏气啦！',
    '停一停！你怎么越打越准呀，我要变小啦！',
  ],
  sneeze: [
    '阿嚏——！彩墨水花飞进鼻子里啦，但这次我先躲过去啦！',
    '呼呼，差点被水枪冲走！再给你一次出招的机会！',
    '阿嚏！这个小词可有点狡猾哦，看准字母再来一发！',
  ],
  victory: [
    '噗通！我彻底被你治好睡意啦，单元贴纸送给你！',
    '服气服气！你是真正的单词神射手，我们交个朋友吧！',
    '哇，浑身洗得亮晶晶的！这枚闪亮贴纸归你啦！',
  ],
}};
"""
    (ROOT / "data" / "wordbooks.js").write_text(wordbooks_code, encoding="utf-8")

    pep_words = sum(len(u["words"]) for u in pep_units)
    ji_words = sum(len(u["words"]) for u in joinin_units)
    uniq = {w["en"].strip().lower() for u in (pep_units + joinin_units) for w in u["words"]}
    print(f"WORDBOOKS_OK pep={len(pep_units)}u/{pep_words}w joinin={len(joinin_units)}u/{ji_words}w union_unique={len(uniq)} issues=0")


if __name__ == "__main__":
    main()
