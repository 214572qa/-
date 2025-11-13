import bcrypt from 'bcryptjs';
import { pool } from './db.js';

/**
 * 主函数，用于初始化数据库并填充演示数据
 */
async function main() {
    console.log('Seeding database with extensive demo data...');

    // 创建多个用户
    const users = [
        { username: 'admin', password: 'password123' },
        { username: 'li_bai', password: 'password123' },
        { username: 'du_fu', password: 'password123' },
        { username: 'bai_juyi', password: 'password123' },
        { username: 'wang_wei', password: 'password123' },
        { username: 'su_shi', password: 'password123' },
        { username: 'li_qingzhao', password: 'password123' },
        { username: 'xin_qiji', password: 'password123' },
        { username: 'user1', password: 'password123' },
        { username: 'user2', password: 'password123' },
        { username: 'user3', password: 'password123' }
    ];

    const userIds = {};
    console.log('Creating users...');
    for (const u of users) {
        const [exist] = await pool.query('SELECT id FROM users WHERE username = ?', [u.username]);
        if (exist.length > 0) {
            userIds[u.username] = exist[0].id;
        } else {
            const hash = await bcrypt.hash(u.password, 10);
            const [res] = await pool.query('INSERT INTO users (username, password_hash) VALUES (?, ?)', [u.username, hash]);
            userIds[u.username] = res.insertId;
        }
    }
    console.log(`Created ${Object.keys(userIds).length} users`);

    // 创建会话与消息表（若不存在）
    console.log('Ensuring conversations & messages tables exist...');
    await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user1_id INT NOT NULL,
      user2_id INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_pair (user1_id, user2_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
    await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT PRIMARY KEY AUTO_INCREMENT,
      conversation_id INT NOT NULL,
      sender_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      read_at TIMESTAMP NULL DEFAULT NULL,
      INDEX idx_conv_time (conversation_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

    // 创建大量帖子
    const posts = [
        { user: 'admin', title: '欢迎来到古风诗词论坛', content: '这里是诗词爱好者的聚集地\n让我们一起品味古典文化之美\n分享心得，交流感悟\n共同传承中华文化！', tags: '公告,欢迎' },
        { user: 'li_bai', title: '论诗酒风流', content: '人生得意须尽欢，莫使金樽空对月。\n诗与酒本是绝配，古今文人雅士多爱饮酒赋诗。\n今日月明风清，不妨共饮一杯，畅谈诗意人生。', tags: '唐诗,感悟,文化' },
        { user: 'du_fu', title: '忧国忧民的诗圣情怀', content: '安得广厦千万间，大庇天下寒士俱欢颜。\n诗歌不仅是抒情，更应关注民生，心系天下。\n让我们用文字记录时代，传递温暖。', tags: '现实主义,情怀' },
        { user: 'bai_juyi', title: '浅谈新乐府运动', content: '文章合为时而著，歌诗合为事而作。\n诗歌应该贴近生活，反映现实，为民请命。\n欢迎大家讨论诗歌的社会功能。', tags: '诗论,文学运动' },
        { user: 'wang_wei', title: '山水田园之美', content: '明月松间照，清泉石上流。\n在喧嚣的世界中，让我们回归自然，感受山水之美。\n分享你喜欢的田园诗词吧！', tags: '山水,田园,自然' },
        { user: 'su_shi', title: '豪放词派的魅力', content: '大江东去，浪淘尽，千古风流人物。\n词不仅可以婉约，更可以豪放。\n让我们一起探讨不同风格的词作。', tags: '宋词,豪放派' },
        { user: 'li_qingzhao', title: '闺阁诗词的细腻情感', content: '寻寻觅觅，冷冷清清，凄凄惨惨戚戚。\n女性视角下的诗词别有一番韵味。\n欢迎分享你心中的婉约之作。', tags: '婉约派,女性文学' },
        { user: 'xin_qiji', title: '爱国情怀的词作', content: '醉里挑灯看剑，梦回吹角连营。\n诗词中的爱国情怀永不过时。\n让我们铭记历史，传承精神。', tags: '爱国,豪放词' },
        { user: 'user1', title: '初学者如何欣赏古诗词', content: '作为初学者，我想请教大家如何更好地欣赏古诗词？\n有哪些入门书籍推荐？如何理解诗词的意境？', tags: '新手,求助,学习' },
        { user: 'user2', title: '我最喜欢的十首唐诗', content: '分享我个人最喜欢的十首唐诗，欢迎大家交流：\n1. 静夜思 - 李白\n2. 春晓 - 孟浩然\n3. 登鹳雀楼 - 王之涣\n4. 相思 - 王维\n5. 枫桥夜泊 - 张继\n...(待续)', tags: '推荐,唐诗,分享' },
        { user: 'user3', title: '现代人如何学习古诗词', content: '在快节奏的现代生活中，我们该如何学习和传承古诗词文化？\n大家有什么好的方法和建议吗？', tags: '讨论,学习,传承' },
        { user: 'li_bai', title: '月下独酌的诗意', content: '花间一壶酒，独酌无相亲。\n举杯邀明月，对影成三人。\n独自饮酒也别有一番情趣。', tags: '唐诗,饮酒,月夜' },
        { user: 'du_fu', title: '三吏三别的现实意义', content: '杜甫的"三吏三别"深刻反映了战乱给百姓带来的苦难。\n这种现实主义精神值得我们学习。', tags: '杜甫,现实主义' },
        { user: 'su_shi', title: '赤壁怀古的历史厚重感', content: '大江东去，浪淘尽，千古风流人物。\n站在赤壁，感受历史的沧桑变迁。', tags: '怀古,宋词' },
        { user: 'wang_wei', title: '禅意诗的意境', content: '空山不见人，但闻人语响。\n王维的诗充满禅意，让人心境平和。', tags: '禅意,山水' },
        { user: 'bai_juyi', title: '长恨歌的爱情悲剧', content: '在天愿作比翼鸟，在地愿为连理枝。\n长恨歌讲述了唐明皇与杨贵妃的爱情故事。', tags: '爱情,叙事诗' },
        { user: 'li_qingzhao', title: '女词人的独特视角', content: '物是人非事事休，欲语泪先流。\n女性诗人的作品更细腻动人。', tags: '女性,婉约' },
        { user: 'xin_qiji', title: '辛弃疾的豪放风格', content: '想当年，金戈铁马，气吞万里如虎。\n辛弃疾的词充满豪情壮志。', tags: '豪放,爱国' },
        { user: 'user1', title: '如何背诵古诗词', content: '大家有什么好的背诵方法吗？\n我总是背了就忘。', tags: '学习,背诵,求助' },
        { user: 'user2', title: '推荐几本诗词鉴赏书籍', content: '最近在学习古诗词，求推荐几本好的鉴赏书籍！', tags: '推荐,书籍' }
    ];

    const postIds = [];
    console.log('Creating posts...');
    for (const p of posts) {
        const [exist] = await pool.query('SELECT id FROM posts WHERE title = ?', [p.title]);
        if (exist.length === 0) {
            const [res] = await pool.query('INSERT INTO posts (user_id, title, content, tags) VALUES (?, ?, ?, ?)', [userIds[p.user], p.title, p.content, p.tags]);
            postIds.push(res.insertId);
        } else {
            postIds.push(exist[0].id);
        }
    }
    console.log(`Created ${postIds.length} posts`);

    // 创建大量诗词
    const poems = [
        { user: 'li_bai', title: '静夜思', content: '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。', dynasty: '唐', author: '李白', tags: '思乡,经典,月夜' },
        { user: 'li_bai', title: '早发白帝城', content: '朝辞白帝彩云间，千里江陵一日还。\n两岸猿声啼不住，轻舟已过万重山。', dynasty: '唐', author: '李白', tags: '山水,豪放' },
        { user: 'li_bai', title: '望庐山瀑布', content: '日照香炉生紫烟，遥看瀑布挂前川。\n飞流直下三千尺，疑是银河落九天。', dynasty: '唐', author: '李白', tags: '写景,瀑布' },
        { user: 'du_fu', title: '春望', content: '国破山河在，城春草木深。\n感时花溅泪，恨别鸟惊心。\n烽火连三月，家书抵万金。\n白头搔更短，浑欲不胜簪。', dynasty: '唐', author: '杜甫', tags: '爱国,感时,战争' },
        { user: 'du_fu', title: '登高', content: '风急天高猿啸哀，渚清沙白鸟飞回。\n无边落木萧萧下，不尽长江滚滚来。\n万里悲秋常作客，百年多病独登台。\n艰难苦恨繁霜鬓，潦倒新停浊酒杯。', dynasty: '唐', author: '杜甫', tags: '秋天,登高,感慨' },
        { user: 'bai_juyi', title: '赋得古原草送别', content: '离离原上草，一岁一枯荣。\n野火烧不尽，春风吹又生。\n远芳侵古道，晴翠接荒城。\n又送王孙去，萋萋满别情。', dynasty: '唐', author: '白居易', tags: '送别,草原' },
        { user: 'wang_wei', title: '九月九日忆山东兄弟', content: '独在异乡为异客，每逢佳节倍思亲。\n遥知兄弟登高处，遍插茱萸少一人。', dynasty: '唐', author: '王维', tags: '思乡,重阳节' },
        { user: 'wang_wei', title: '鹿柴', content: '空山不见人，但闻人语响。\n返景入深林，复照青苔上。', dynasty: '唐', author: '王维', tags: '山水,禅意' },
        { user: 'su_shi', title: '水调歌头·明月几时有', content: '明月几时有？把酒问青天。\n不知天上宫阙，今夕是何年。\n我欲乘风归去，又恐琼楼玉宇，高处不胜寒。\n起舞弄清影，何似在人间。\n转朱阁，低绮户，照无眠。\n不应有恨，何事长向别时圆？\n人有悲欢离合，月有阴晴圆缺，此事古难全。\n但愿人长久，千里共婵娟。', dynasty: '宋', author: '苏轼', tags: '中秋,月亮,祝福' },
        { user: 'su_shi', title: '念奴娇·赤壁怀古', content: '大江东去，浪淘尽，千古风流人物。\n故垒西边，人道是，三国周郎赤壁。\n乱石穿空，惊涛拍岸，卷起千堆雪。\n江山如画，一时多少豪杰。', dynasty: '宋', author: '苏轼', tags: '怀古,豪放,赤壁' },
        { user: 'li_qingzhao', title: '如梦令·常记溪亭日暮', content: '常记溪亭日暮，沉醉不知归路。\n兴尽晚回舟，误入藕花深处。\n争渡，争渡，惊起一滩鸥鹭。', dynasty: '宋', author: '李清照', tags: '回忆,田园' },
        { user: 'li_qingzhao', title: '声声慢·寻寻觅觅', content: '寻寻觅觅，冷冷清清，凄凄惨惨戚戚。\n乍暖还寒时候，最难将息。\n三杯两盏淡酒，怎敌他、晚来风急？\n雁过也，正伤心，却是旧时相识。', dynasty: '宋', author: '李清照', tags: '婉约,愁绪' },
        { user: 'xin_qiji', title: '破阵子·为陈同甫赋壮词以寄之', content: '醉里挑灯看剑，梦回吹角连营。\n八百里分麾下炙，五十弦翻塞外声。\n沙场秋点兵。\n马作的卢飞快，弓如霹雳弦惊。\n了却君王天下事，赢得生前身后名。\n可怜白发生！', dynasty: '宋', author: '辛弃疾', tags: '豪放,爱国,壮志' },
        { user: 'xin_qiji', title: '青玉案·元夕', content: '东风夜放花千树，更吹落，星如雨。\n宝马雕车香满路。\n凤箫声动，玉壶光转，一夜鱼龙舞。\n蛾儿雪柳黄金缕，笑语盈盈暗香去。\n众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。', dynasty: '宋', author: '辛弃疾', tags: '元宵节,相思' },
        { user: 'user1', title: '咏春', content: '春风拂柳绿如烟，细雨润花香满园。\n莺歌燕舞欢声起，万物复苏又一年。', dynasty: '现代', author: '佚名', tags: '春天,原创' },
        { user: 'user2', title: '秋思', content: '落叶纷飞满地金，秋风瑟瑟送寒侵。\n举杯望月思故里，游子心中念故人。', dynasty: '现代', author: '佚名', tags: '秋天,思乡,原创' }
    ];

    const poemIds = [];
    console.log('Creating poems...');
    for (const po of poems) {
        const [exist] = await pool.query('SELECT id FROM poems WHERE title = ? AND author = ?', [po.title, po.author]);
        if (exist.length === 0) {
            const [res] = await pool.query('INSERT INTO poems (user_id, title, content, dynasty, author, tags) VALUES (?, ?, ?, ?, ?, ?)', [userIds[po.user], po.title, po.content, po.dynasty, po.author, po.tags]);
            poemIds.push(res.insertId);
        } else {
            poemIds.push(exist[0].id);
        }
    }
    console.log(`Created ${poemIds.length} poems`);

    // 创建评论
    console.log('Creating comments...');
    let commentCount = 0;
    for (const postId of postIds.slice(0, 10)) {
        const commentUsers = ['du_fu', 'li_bai', 'user1', 'user2', 'bai_juyi'];
        const comments = [
            '写得真好！',
            '深有同感',
            '受益匪浅',
            '感谢分享',
            '学习了'
        ];
        for (let i = 0; i < Math.min(3, commentUsers.length); i++) {
            try {
                await pool.query('INSERT INTO comments (target_type, target_id, user_id, content) VALUES (?, ?, ?, ?)', ['post', postId, userIds[commentUsers[i]], comments[i % comments.length]]);
                commentCount++;
            } catch (e) {
                // ignore duplicates
            }
        }
    }
    console.log(`Created ${commentCount} comments`);

    // 创建互动数据
    console.log('Creating reactions...');
    let reactionCount = 0;
    const reactionUsers = ['user1', 'user2', 'user3', 'li_bai', 'du_fu'];

    // 为帖子添加互动
    for (const postId of postIds.slice(0, 15)) {
        for (const username of reactionUsers.slice(0, Math.floor(Math.random() * 3) + 1)) {
            const types = ['like', 'favorite'];
            const type = types[Math.floor(Math.random() * types.length)];
            try {
                await pool.query('INSERT IGNORE INTO reactions (user_id, target_type, target_id, type) VALUES (?, ?, ?, ?)', [userIds[username], 'post', postId, type]);
                reactionCount++;
            } catch (e) {
                // ignore
            }
        }
    }

    // 为诗词添加互动
    for (const poemId of poemIds.slice(0, 12)) {
        for (const username of reactionUsers.slice(0, Math.floor(Math.random() * 4) + 1)) {
            const types = ['like', 'favorite'];
            const type = types[Math.floor(Math.random() * types.length)];
            try {
                await pool.query('INSERT IGNORE INTO reactions (user_id, target_type, target_id, type) VALUES (?, ?, ?, ?)', [userIds[username], 'poem', poemId, type]);
                reactionCount++;
            } catch (e) {
                // ignore
            }
        }
    }
    console.log(`Created ${reactionCount} reactions`);

    // 创建示例私信会话与消息
    console.log('Creating sample conversations & messages...');
    async function ensureConversation(u1, u2) {
        const a = Math.min(userIds[u1], userIds[u2]);
        const b = Math.max(userIds[u1], userIds[u2]);
        const [exist] = await pool.query('SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ?', [a, b]);
        if (exist.length > 0) return exist[0].id;
        const [res] = await pool.query('INSERT INTO conversations (user1_id, user2_id) VALUES (?, ?)', [a, b]);
        return res.insertId;
    }

    const conv1 = await ensureConversation('li_bai', 'du_fu');
    const conv2 = await ensureConversation('admin', 'user1');

    const dmSamples = [
        { conv: conv1, sender: 'li_bai', content: '子美，今夜月明如练，可否同赏？' },
        { conv: conv1, sender: 'du_fu', content: '太白，风雨兼程亦不误诗酒。' },
        { conv: conv1, sender: 'li_bai', content: '人生得意须尽欢，莫使金樽空对月。' },
        { conv: conv2, sender: 'admin', content: '欢迎加入古风论坛，有问题随时私信我。' },
        { conv: conv2, sender: 'user1', content: '谢谢！私信功能很赞，界面也很有韵味～' }
    ];

    let msgCount = 0;
    for (const m of dmSamples) {
        await pool.query(
            'INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)', [m.conv, userIds[m.sender], m.content]
        );
        msgCount++;
    }
    console.log(`Created ${msgCount} messages across ${[conv1, conv2].length} conversations`);

    console.log('\n=== Seeding Complete ===');
    console.log(`Users: ${Object.keys(userIds).length}`);
    console.log(`Posts: ${postIds.length}`);
    console.log(`Poems: ${poemIds.length}`);
    console.log(`Comments: ${commentCount}`);
    console.log(`Reactions: ${reactionCount}`);
    console.log('\nYou can login with:');
    console.log('Username: admin / Password: password123');
    console.log('Username: li_bai / Password: password123');
    console.log('Username: user1 / Password: password123');

    process.exit(0);
}

main().catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
});