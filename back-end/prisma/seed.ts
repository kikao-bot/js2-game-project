import {prisma} from "@/lib/prisma";

async function main() {
  await prisma.todo.deleteMany();
  await prisma.user.deleteMany();

  const users = await Promise.all([
    prisma.user.create({
      data: {
        username: "alice",
        password: "password123",
      },
    }),
    prisma.user.create({
      data: {
        username: "bob",
        password: "password123",
      },
    }),
    prisma.user.create({
      data: {
        username: "charlie",
        password: "password123",
      },
    }),
    prisma.user.create({
      data: {
        username: "david",
        password: "password123",
      },
    }),
  ]);

  const todos = Array.from({ length: 1000 }, (_, index) => ({
    title: `Todo ${index + 1}`,
    completed: Math.random() > 0.5,
    userId: users[Math.floor(index / 250)].id,
  }));

  await prisma.todo.createMany({
    data: todos,
  });

  console.log("✅ Seed completed");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });