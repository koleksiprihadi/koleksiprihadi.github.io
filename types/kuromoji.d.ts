declare module "kuromoji" {
  export type IpadicFeatures = {
    surface_form: string;
    basic_form: string;
    pos: string;
    reading?: string;
  };
  export type Tokenizer<T> = { tokenize(text: string): T[] };
  const kuromoji: {
    builder(options: { dicPath: string }): {
      build(cb: (err: Error | null, tokenizer: Tokenizer<IpadicFeatures>) => void): void;
    };
  };
  export default kuromoji;
}
