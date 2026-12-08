const horaBrasilia = new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" });

export function saudacao(agora: Date = new Date()): "Bom dia" | "Boa tarde" | "Boa noite" {
  const hora = Number(horaBrasilia.format(agora));
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}
