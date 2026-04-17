export const getGithubAssetUrl = (enName) => {
  return `./images/(${enName}).jpg`;
};

export const getSeededRandom = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = Math.imul(31, hash) + str.charCodeAt(i) | 0;
    return (Math.abs(hash) % 1000) / 1000;
};
