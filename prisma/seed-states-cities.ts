import { PrismaClient } from '@prisma/client';
import { State, City } from 'country-state-city';

const prisma = new PrismaClient();

async function main() {
  console.log('Syncing states and cities for India from external package...');
  
  const extStates = State.getStatesOfCountry('IN');
  let stateCount = 0;
  let cityCount = 0;

  for (const es of extStates) {
    let state = await prisma.state.findUnique({ where: { code: es.isoCode } });
    if (!state) {
      state = await prisma.state.create({
        data: { name: es.name, code: es.isoCode, status: 'active' }
      });
      stateCount++;
    }

    const extCities = City.getCitiesOfState('IN', es.isoCode);
    
    // To avoid duplicates, find existing cities
    const existingCities = await prisma.city.findMany({ where: { stateId: state.id } });
    const existingNames = new Set(existingCities.map(c => c.name));

    const citiesToCreate = extCities
      .filter(ec => !existingNames.has(ec.name))
      .map(ec => ({
        name: ec.name,
        stateId: state!.id,
        status: 'active'
      }));

    if (citiesToCreate.length > 0) {
      await prisma.city.createMany({ data: citiesToCreate });
      cityCount += citiesToCreate.length;
    }
  }

  console.log(`Successfully synced ${stateCount} new states and ${cityCount} new cities.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
