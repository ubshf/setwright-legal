export const exerciseDisplayName=(name,equipment)=>equipment?`${equipment} ${name.replace(/^(Barbell|Dumbbell|Kettlebell|Smith|Langhantel|Kurzhantel|Kabelzug|Maschine)\s+/i,'')}`:name;
export const knownLoadKg=row=>Math.max(0,Number(row?.kg)||0)+Math.max(0,Number(row?.extraKg)||0);
export const workingVolumeKg=rows=>rows.filter(row=>row?.done&&!row.warmup).reduce((sum,row)=>sum+knownLoadKg(row)*Math.max(0,Number(row.reps)||0),0);
