import { PrismaClient } from '@prisma/client'


const Prisma = new PrismaClient({
  log: ["query", "warn", "error"]
});

const connectDB= async () => {
    try{
        await Prisma.$connect();
        console.log("db connected!");
    }
    catch(err){
        console.error("there was an error ${error.message}");
    }
}

const disconnectDB= async () => {
     await Prisma.$disconnect();
      console.log("db disconnected")
}


export {Prisma, connectDB, disconnectDB};