'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import type { PatientFormData } from '../schemas/patient.schema';
import { PatientSchema } from '../schemas/patient.schema';
import { AuditService } from '@/core/logging/audit.service';
import { useDI } from '@/core/di/DIContext';

export function PatientForm() {
  // Use React Context for DI (lifecycle-aware)
  const auditService = useDI(AuditService);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PatientFormData>({
    resolver: zodResolver(PatientSchema),
  });

  const onSubmit = async (data: PatientFormData): Promise<void> => {
    // Audit log: Form submission
    await auditService.logUserAction({
      userId: 'current-user-id', // TODO: Get from session
      action: 'SUBMIT_PATIENT_FORM',
      resourceType: 'patient',
      resourceId: data.mrn,
      correlationId: `form-${Date.now()}`,
      afterState: data,
    });

    // TODO: Submit to API
    console.log('Form submitted:', data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label htmlFor="firstName">First Name</label>
        <input id="firstName" {...register('firstName')} />
        {errors.firstName && <span>{errors.firstName.message}</span>}
      </div>

      <div>
        <label htmlFor="lastName">Last Name</label>
        <input id="lastName" {...register('lastName')} />
        {errors.lastName && <span>{errors.lastName.message}</span>}
      </div>

      <div>
        <label htmlFor="dateOfBirth">Date of Birth</label>
        <input id="dateOfBirth" type="date" {...register('dateOfBirth')} />
        {errors.dateOfBirth && <span>{errors.dateOfBirth.message}</span>}
      </div>

      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" {...register('email')} />
        {errors.email && <span>{errors.email.message}</span>}
      </div>

      <div>
        <label htmlFor="phone">Phone</label>
        <input id="phone" {...register('phone')} />
        {errors.phone && <span>{errors.phone.message}</span>}
      </div>

      <div>
        <label htmlFor="mrn">MRN</label>
        <input id="mrn" {...register('mrn')} />
        {errors.mrn && <span>{errors.mrn.message}</span>}
      </div>

      <button type="submit">Submit</button>
    </form>
  );
}
