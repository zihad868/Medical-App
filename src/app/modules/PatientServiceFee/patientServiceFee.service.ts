
import { PatientServiceFee } from "@prisma/client";
import prisma from "../../../shared/prisma";

const createPatientServiceFee = async (
  data: PatientServiceFee
): Promise<PatientServiceFee> => {
  const existingPatientServiceFee = await prisma.patientServiceFee.findFirst();

  if (existingPatientServiceFee) {
    const result = await prisma.patientServiceFee.update({
      where: {
        id: existingPatientServiceFee.id,
      },
      data,
    });
    return result;
  }

  const result = await prisma.patientServiceFee.create({
    data,
  });
  return result;
};

const getPatientServiceFees = async (): Promise<PatientServiceFee[]> => {
  const result = await prisma.patientServiceFee.findMany();
  return result;
};

export const PatientServiceFeeService = {
  createPatientServiceFee,
  getPatientServiceFees,
};
