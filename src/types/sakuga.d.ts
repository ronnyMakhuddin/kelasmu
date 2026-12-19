import "react";

type SkProps = React.HTMLAttributes<HTMLElement> & {
  word?: string;
  variant?: string;
  busy?: string;
  checked?: string;
  name?: string;
  value?: string;
  label?: string;
  block?: string;
};

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "sk-submit": SkProps;
      "sk-check": SkProps;
    }
  }
}
