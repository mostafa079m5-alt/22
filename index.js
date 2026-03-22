const { 
    Client, GatewayIntentBits, PermissionsBitField, EmbedBuilder, 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, UserSelectMenuBuilder,
    ModalBuilder, TextInputBuilder, TextInputStyle, InteractionType 
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// --- الإعدادات العامة ---
const TOKEN = 'MTM0NTA4NDU0NTkyOTcwNzU2Mg.GBZ-wf.V-L73LOJr1yjh6jZkKSu88o0kPI2gFcKgOseik'; 
const PREFIX = "!"; 
const AUTHORIZED_ROLE_ID = '1469066953925853417'; // رتبة الرقابة (للاستدعاء)
const STAFF_ROLE_ID = "1478474968625975347";     // رتبة الإدارة (للتحذيرات)
const CALLUP_ROLE_NAME = "🚫 𝗥𝗧〢استدعاء رقابي";

const stashedRoles = new Map();

client.once('ready', () => {
    console.log(`✅ تم تشغيل البوت بنجاح باسم: ${client.user.tag}`);
    console.log(`🚀 الأنظمة المدمجة: الأوامر الأساسية، الاستدعاء، والتحذيرات.`);
});

// --- أولاً: معالجة الرسائل (Message Based Commands) ---
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // 1. أمر إعداد لوحة الاستدعاء (Setup)
    if (message.content === '/setup' && message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        const panelEmbed = new EmbedBuilder()
            .setTitle('🛡️ مركز التحكم بالاستدعاءات | Respect')
            .setDescription('يمكن للإدارة استخدام الأزرار أدناه للتحكم في استدعاء الأعضاء.\n\n**• استدعاء عضو:** لسحب رتبه ومنحه رتبة الاستدعاء.\n**• إنهاء استدعاء:** لإعادة الرتب السابقة للعضو.')
            .setColor('#2b2d31')
            .setImage('https://pbs.twimg.com/media/GgE2DG2WQAA84wq.jpg') 
            .setThumbnail(message.guild.iconURL())
            .setFooter({ text: 'Respect Management System', iconURL: message.guild.iconURL() });

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('btn_call').setLabel('استدعاء عضو').setStyle(ButtonStyle.Danger).setEmoji('⚠️'),
            new ButtonBuilder().setCustomId('btn_end').setLabel('إنهاء استدعاء').setStyle(ButtonStyle.Success).setEmoji('✅')
        );

        return message.channel.send({ embeds: [panelEmbed], components: [buttons] });
    }

    // 2. نظام التحذيرات (Prefix Commands)
    if (message.content.startsWith(PREFIX)) {
        const args = message.content.slice(PREFIX.length).trim().split(/ +/);
        const command = args.shift().toLowerCase();

        const role1 = message.guild.roles.cache.find(r => r.name === '⚠ 𝗥𝗧〢 Warn  1');
        const role2 = message.guild.roles.cache.find(r => r.name === '⚠ 𝗥𝗧〢 Warn  2');
        const role3 = message.guild.roles.cache.find(r => r.name === '⚠ 𝗥𝗧〢 Warn  3');

        // أمر warn
        if (command === 'warn') {
            if (!message.member.roles.cache.has(STAFF_ROLE_ID)) return message.reply("❌ عذراً، هذا الأمر مخصص للإدارة فقط.");
            const member = message.mentions.members.first();
            const reason = args.slice(1).join(" ") || "بدون سبب محدد";

            if (!member) return message.reply("⚠️ من فضلك منشن العضو! مثال: `!warn @user السبب` ");
            if (!role1 || !role2 || !role3) return message.reply("❌ خطأ: لم يتم العثور على رتب التحذير في السيرفر.");

            let addedRoleName = "";
            if (member.roles.cache.has(role2.id)) { await member.roles.add(role3); addedRoleName = "warn3"; }
            else if (member.roles.cache.has(role1.id)) { await member.roles.add(role2); addedRoleName = "warn2"; }
            else { await member.roles.add(role1); addedRoleName = "warn1"; }

            message.channel.send(`✅ تم إعطاء **${member.user.tag}** رتبة **${addedRoleName}**\nالسبب: ${reason}`);
            member.send(`⚠️ تنبيه: حصلت على تحذير في سيرفر **${message.guild.name}**\nالرتبة: **${addedRoleName}**\nالسبب: ${reason}`).catch(() => {});
        }

        // أمر unwarn
        if (command === 'unwarn') {
            if (!message.member.roles.cache.has(STAFF_ROLE_ID)) return message.reply("❌ ليس لديك صلاحية لإزالة التحذيرات.");
            const member = message.mentions.members.first();
            if (!member) return message.reply("⚠️ من فضلك منشن العضو لإزالة التحذير عنه.");

            let removedRoleName = "";
            if (member.roles.cache.has(role3?.id)) { await member.roles.remove(role3); removedRoleName = "warn3"; }
            else if (member.roles.cache.has(role2?.id)) { await member.roles.remove(role2); removedRoleName = "warn2"; }
            else if (member.roles.cache.has(role1?.id)) { await member.roles.remove(role1); removedRoleName = "warn1"; }
            else return message.reply("❌ هذا العضو ليس لديه أي رتب تحذير لإزالتها.");

            message.channel.send(`✅ تم إزالة رتبة **${removedRoleName}** عن ${member.user.tag}.`);
            member.send(`✨ تم إزالة تحذير (**${removedRoleName}**) عنك في سيرفر **${message.guild.name}**.`).catch(() => {});
        }
    }
});

// --- ثانياً: معالجة التفاعلات (Interactions: Buttons, Modals, Slaps) ---
client.on('interactionCreate', async (interaction) => {
    
    // 1. أوامر Slash Commands (من السكربت الأول)
    if (interaction.isChatInputCommand()) {
        if (interaction.commandName === "app") await interaction.reply("dev by MTA");

        if (interaction.commandName === "clear") {
            const amount = interaction.options.getInteger("amount");
            if (amount < 1 || amount > 100) return interaction.reply({ content: "العدد لازم يكون بين 1 و 100 فقط!", ephemeral: true });
            try {
                await interaction.channel.bulkDelete(amount, true);
                await interaction.reply({ content: `تم مسح ${amount} رسالة! ✅`, ephemeral: true });
            } catch (err) {
                await interaction.reply({ content: "في خطأ، البوت ما قدر يمسح الرسائل.", ephemeral: true });
            }
        }

        if (interaction.commandName === "ping") {
            const sent = await interaction.reply({ content: "Pinging...", fetchReply: true });
            interaction.editReply(`Pong! 🏓 ${sent.createdTimestamp - interaction.createdTimestamp}ms`);
        }

        if (interaction.commandName === "userinfo") {
            const user = interaction.options.getUser("user") || interaction.user;
            await interaction.reply(`اسم المستخدم: ${user.tag}\nID: ${user.id}`);
        }

        if (interaction.commandName === "serverinfo") {
            const guild = interaction.guild;
            await interaction.reply(`اسم السيرفر: ${guild.name}\nعدد الأعضاء: ${guild.memberCount}\nID: ${guild.id}`);
        }
    }

    // 2. منطق نظام الاستدعاء (Buttons & Select Menus)
    const isAuthorized = interaction.member.roles.cache.has(AUTHORIZED_ROLE_ID) || 
                         interaction.member.permissions.has(PermissionsBitField.Flags.Administrator);

    if (interaction.isButton() || interaction.isAnySelectMenu()) {
        if (!isAuthorized) return interaction.reply({ content: '❌ هذا الزر للرقابه فقط.', ephemeral: true });

        if (interaction.customId === 'btn_call') {
            const userSelect = new UserSelectMenuBuilder()
                .setCustomId('select_user_to_call')
                .setPlaceholder('ابحث عن العضو أو اختره من القائمة...')
                .setMinValues(1).setMaxValues(1);
            const row = new ActionRowBuilder().addComponents(userSelect);
            await interaction.reply({ content: 'الرجاء اختيار العضو المراد استدعاؤه:', components: [row], ephemeral: true });
        }

        if (interaction.customId === 'select_user_to_call') {
            const targetId = interaction.values[0];
            const modal = new ModalBuilder().setCustomId(`modal_call_${targetId}`).setTitle('تفاصيل الاستدعاء الإداري');
            const reasonInput = new TextInputBuilder()
                .setCustomId('call_reason').setLabel("ما هو سبب الاستدعاء؟").setStyle(TextInputStyle.Paragraph).setRequired(true);
            modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
            await interaction.showModal(modal);
        }

        if (interaction.customId === 'btn_end') {
            const userSelect = new UserSelectMenuBuilder().setCustomId('select_user_to_end').setPlaceholder('اختر العضو لإعادة رتبه...');
            const row = new ActionRowBuilder().addComponents(userSelect);
            await interaction.reply({ content: 'اختر العضو الذي انتهى استدعاؤه:', components: [row], ephemeral: true });
        }

        if (interaction.customId === 'select_user_to_end') {
            const targetId = interaction.values[0];
            if (!stashedRoles.has(targetId)) return interaction.reply({ content: 'هذا العضو ليس لديه رتب محفوظة.', ephemeral: true });
            const member = await interaction.guild.members.fetch(targetId);
            const callupRole = interaction.guild.roles.cache.find(r => r.name === CALLUP_ROLE_NAME);
            if (callupRole) await member.roles.remove(callupRole);
            await member.roles.add(stashedRoles.get(targetId));
            stashedRoles.delete(targetId);
            await interaction.reply({ content: `✅ تم إنهاء استدعاء ${member.user.tag} بنجاح.`, ephemeral: true });
        }
    }

    // 3. معالجة Modal Submit (السبب في الاستدعاء)
    if (interaction.type === InteractionType.ModalSubmit) {
        if (interaction.customId.startsWith('modal_call_')) {
            await interaction.deferReply({ ephemeral: true });
            const targetId = interaction.customId.split('_')[2];
            const reason = interaction.fields.getTextInputValue('call_reason');
            
            try {
                const member = await interaction.guild.members.fetch(targetId);
                const moderator = interaction.member; // الشخص اللي ضغط الزر
                const callupRole = interaction.guild.roles.cache.find(r => r.name === CALLUP_ROLE_NAME);
                if (!callupRole) return interaction.editReply('❌ رتبة الاستدعاء غير موجودة!');

                // التعديل المطلوب: يسحب الرتب الأقل فقط
                const rolesToStash = member.roles.cache.filter(role => 
                    role.id !== interaction.guild.id && 
                    !role.managed &&
                    role.position < moderator.roles.highest.position
                );

                if (rolesToStash.size === 0 && member.roles.highest.position >= moderator.roles.highest.position) {
                    return interaction.editReply('❌ لا يمكنك استدعاء هذا الشخص لأن رتبته مساوية لك أو أعلى منك.');
                }

                stashedRoles.set(member.id, rolesToStash.map(r => r.id));

                await member.roles.remove(rolesToStash);
                await member.roles.add(callupRole);

                const dmEmbed = new EmbedBuilder()
                    .setColor('#FF0000').setTitle('🚨 استدعاء رقابي - سيرفر ريسبكت')
                    .addFields(
                        { name: '👤 المسؤول:', value: `${interaction.user.tag}`, inline: true },
                        { name: '📝 السبب:', value: `\`\`\`${reason}\`\`\`` },
                        { name: '⚠️ توجيه:', value: 'توجه فوراً لانتظار الرقابه لتجنب العقوبة.' }
                    ).setTimestamp();

                await member.send({ embeds: [dmEmbed] }).catch(() => {});
                await interaction.editReply(`✅ تم استدعاء ${member.user.tag}.`);
                
                interaction.channel.send({
                    embeds: [new EmbedBuilder().setColor('Orange').setDescription(`⚠️ **استدعاء جديد**\n**العضو:** <@${member.id}>\n**بواسطة:** <@${interaction.user.id}>\n**السبب:** ${reason}`)]
                });
            } catch (err) {
                interaction.editReply('❌ فشل الاستدعاء (تحقق من الصلاحيات).');
            }
        }
    }
});

client.login("MTM0NTA4NDU0NTkyOTcwNzU2Mg.GBZ-wf.V-L73LOJr1yjh6jZkKSu88o0kPI2gFcKgOseik");