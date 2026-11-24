
'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

require('dotenv').config({
  path: path.resolve(__dirname, '..', '.env'),
});

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const scryptAsync = promisify(crypto.scrypt);

const ACCOUNT = {
  username: 'yousef',
  email: 'yousefwaleed944@gmail.com',
  displayName: 'Youssef Waleed',
};

function hiddenPrompt(label) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;

    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(new Error('شغل الأمر من PowerShell أو CMD تفاعلي.'));
      return;
    }

    let value = '';
    let finished = false;
    const wasRaw = Boolean(stdin.isRaw);

    function cleanup() {
      if (finished) return;
      finished = true;
      stdin.removeListener('data', onData);
      stdin.setRawMode(wasRaw);
      stdin.pause();
      process.stdout.write('\n');
    }

    function onData(chunk) {
      for (const char of String(chunk)) {
        if (char === '\u0003') {
          cleanup();
          reject(new Error('تم إلغاء العملية.'));
          return;
        }

        if (char === '\r' || char === '\n') {
          cleanup();
          resolve(value);
          return;
        }

        if (char === '\u0008' || char === '\u007f') {
          if (value.length) {
            value = value.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }

        if (char >= ' ' && char !== '\u007f') {
          value += char;
          process.stdout.write('*');
        }
      }
    }

    process.stdout.write(label);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

function validatePassword(password) {
  if (password.length < 14) {
    throw new Error('كلمة المرور يجب ألا تقل عن 14 حرفاً.');
  }

  if (!/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)) {
    throw new Error('استخدم حرفاً صغيراً وحرفاً كبيراً ورقماً.');
  }

  if (/\s/.test(password)) {
    throw new Error('لا تستخدم مسافات.');
  }
}

async function makePasswordHash(password) {
  const salt = crypto.randomBytes(16);

  const hash = await scryptAsync(
    password,
    salt,
    64,
    {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    }
  );

  return `scrypt$16384$8$1$${salt.toString('hex')}$${Buffer.from(hash).toString('hex')}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL غير موجود في server/.env.');
  }

  console.log('\nإنشاء أول حساب ERP Super Admin');
  console.log(`Username: ${ACCOUNT.username}`);
  console.log(`Email: ${ACCOUNT.email}`);

  const password = await hiddenPrompt('\nكلمة المرور الجديدة: ');
  validatePassword(password);

  const confirmation = await hiddenPrompt('أعد كتابة كلمة المرور: ');

  if (password !== confirmation) {
    throw new Error('كلمتا المرور غير متطابقتين.');
  }

  const passwordHash = await makePasswordHash(password);

  await prisma.$transaction(async (tx) => {
    const role = await tx.erpRole.findUnique({
      where: { code: 'SUPER_ADMIN' },
    });

    if (!role) {
      throw new Error('دور SUPER_ADMIN غير موجود. طبق Migration أولاً.');
    }

    const existing = await tx.erpUserRole.findFirst({
      where: { roleId: role.id },
    });

    if (existing) {
      throw new Error('يوجد Super Admin بالفعل.');
    }

    const duplicate = await tx.erpUser.findFirst({
      where: {
        OR: [
          { username: ACCOUNT.username },
          { email: ACCOUNT.email },
        ],
      },
    });

    if (duplicate) {
      throw new Error('اسم المستخدم أو البريد مستخدم بالفعل.');
    }

    const user = await tx.erpUser.create({
      data: {
        username: ACCOUNT.username,
        email: ACCOUNT.email,
        displayName: ACCOUNT.displayName,
        passwordHash,
        isActive: true,
        mustChangePassword: true,
        roles: {
          create: {
            roleId: role.id,
          },
        },
      },
    });

    await tx.erpAuditLog.create({
      data: {
        actorUserId: user.id,
        action: 'SUPER_ADMIN_BOOTSTRAPPED',
        module: 'security',
        entityType: 'ErpUser',
        entityId: user.id,
        afterData: {
          username: user.username,
          email: user.email,
          role: 'SUPER_ADMIN',
        },
        metadata: {
          method: 'local_cli',
          mustChangePassword: true,
        },
      },
    });

    console.log('\nتم إنشاء حساب Super Admin بنجاح.');
    console.log(`User ID: ${user.id}`);
    console.log('يجب تغيير كلمة المرور عند أول تسجيل دخول.');
  });
}

main()
  .catch((error) => {
    console.error('\nفشل إنشاء الحساب:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

