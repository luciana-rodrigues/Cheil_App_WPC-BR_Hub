import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@wpc-hub.com' },
    update: {},
    create: {
      email: 'admin@wpc-hub.com',
      password: hashedPassword,
      name: 'Administrador',
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create permissions for admin (all modules, full access)
  const modules = [
    'WIKI', 'GLOSSARY', 'GUIDES', 'TUTORIALS', 'USEFUL_LINKS',
    'AI_PROJECTS', 'TODO', 'TEAM', 'JIRA_MONITOR', 'REPOSITORIES',
    'QA', 'REPORTS', 'ADMIN_PANEL',
  ];

  for (const mod of modules) {
    await prisma.userPermission.upsert({
      where: {
        userId_module: {
          userId: admin.id,
          module: mod as any,
        },
      },
      update: {
        canView: true,
        canEdit: true,
        canDelete: true,
      },
      create: {
        userId: admin.id,
        module: mod as any,
        canView: true,
        canEdit: true,
        canDelete: true,
      },
    });
  }

  console.log('✅ Admin permissions set');

  // Create team member for admin
  await prisma.teamMember.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      position: 'Administrador do Sistema',
      department: 'TI',
    },
  });

  console.log('✅ Admin team member created');

  // Seed some glossary terms
  const terms = [
    { term: 'API', definition: 'Interface de Programação de Aplicações', explanation: 'Uma API (Application Programming Interface) é um conjunto de definições e protocolos para construir e integrar software de aplicações. APIs permitem que seus produtos e serviços comuniquem-se com outros, sem precisar saber como eles foram implementados.', category: 'Tecnologia' },
    { term: 'CI/CD', definition: 'Integração Contínua / Entrega Contínua', explanation: 'CI/CD é uma metodologia de desenvolvimento que automatiza a integração de código de múltiplos desenvolvedores e a entrega automatizada de software para ambientes de produção.', category: 'DevOps' },
    { term: 'SLA', definition: 'Acordo de Nível de Serviço', explanation: 'SLA (Service Level Agreement) é um contrato entre um provedor de serviço e o cliente que define o nível de serviço esperado.', category: 'Gestão' },
    { term: 'Sprint', definition: 'Ciclo de desenvolvimento de tempo fixo', explanation: 'No framework Scrum, um Sprint é um período de tempo fixo (geralmente 2 semanas) onde a equipe se compromete a entregar um conjunto de funcionalidades.', category: 'Agile' },
    { term: 'QA', definition: 'Garantia de Qualidade', explanation: 'QA (Quality Assurance) é o processo sistemático de verificar se um produto ou serviço atende aos requisitos especificados e às expectativas do cliente.', category: 'Qualidade' },
  ];

  for (const t of terms) {
    await prisma.glossaryTerm.upsert({
      where: { id: t.term }, // will fail on first run, that's OK
      update: {},
      create: { ...t, authorId: admin.id },
    }).catch(() => {
      // Create if not exists
      return prisma.glossaryTerm.create({ data: { ...t, authorId: admin.id } });
    });
  }

  console.log('✅ Glossary terms seeded');

  // Seed some useful links
  const links = [
    { title: 'Jira', url: 'https://jira.atlassian.com', description: 'Sistema de gestão de projetos', category: 'Ferramentas', icon: '🎯' },
    { title: 'Confluence', url: 'https://confluence.atlassian.com', description: 'Wiki corporativa', category: 'Ferramentas', icon: '📖' },
    { title: 'GitHub', url: 'https://github.com', description: 'Repositório de código', category: 'Desenvolvimento', icon: '💻' },
    { title: 'Figma', url: 'https://figma.com', description: 'Design e prototipação', category: 'Design', icon: '🎨' },
    { title: 'Slack', url: 'https://slack.com', description: 'Comunicação da equipe', category: 'Comunicação', icon: '💬' },
  ];

  for (const link of links) {
    await prisma.usefulLink.create({ data: { ...link, authorId: admin.id } }).catch(() => {});
  }

  console.log('✅ Useful links seeded');

  // Create a sample wiki page
  await prisma.wikiPage.create({
    data: {
      title: 'Bem-vindo ao WPC-BR Hub',
      icon: '🏠',
      content: JSON.stringify([
        { type: 'heading', content: [{ type: 'text', text: 'Bem-vindo ao WPC-BR Hub!' }], props: { level: 1 } },
        { type: 'paragraph', content: [{ type: 'text', text: 'Esta é a Wiki do WPC-BR Hub. Aqui você pode documentar processos, criar tutoriais e compartilhar conhecimento com a equipe.' }] },
      ]),
      authorId: admin.id,
    },
  }).catch(() => {});

  console.log('✅ Wiki page seeded');

  console.log('🎉 Seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
